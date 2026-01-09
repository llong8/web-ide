package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/fsnotify/fsnotify"
	"github.com/gorilla/websocket"
	"github.com/spf13/viper"
)

var upgrader = websocket.Upgrader{
	CheckOrigin: func(r *http.Request) bool { return true },
}

type FileNode struct {
	Name     string      `json:"name"`
	Path     string      `json:"path"`
	Type     string      `json:"type"`
	Children []*FileNode `json:"children,omitempty"`
}

type ClientMessage struct {
	Type    string `json:"type"`
	Path    string `json:"path,omitempty"`
	Content string `json:"content,omitempty"`
	Data    string `json:"data,omitempty"`
	Cols    int    `json:"cols,omitempty"`
	Rows    int    `json:"rows,omitempty"`
}

type ServerMessage struct {
	Type    string      `json:"type"`
	Files   []*FileNode `json:"files,omitempty"`
	Path    string      `json:"path,omitempty"`
	Content string      `json:"content,omitempty"`
	Data    string      `json:"data,omitempty"`
	Error   string      `json:"error,omitempty"`
	Workdir string      `json:"workdir,omitempty"`
}

type Session struct {
	conn    *websocket.Conn
	workdir string
	watcher *fsnotify.Watcher
	mu      sync.Mutex
	done    chan struct{}
	pty     PTY
}

func initConfig() {
	viper.SetConfigName("config")
	viper.SetConfigType("yaml")
	viper.AddConfigPath(".")

	// 默认值
	viper.SetDefault("server.port", 50081)

	// 环境变量覆盖 (SERVER_PORT 覆盖 server.port)
	viper.SetEnvKeyReplacer(strings.NewReplacer(".", "_"))
	viper.AutomaticEnv()

	if err := viper.ReadInConfig(); err != nil {
		log.Printf("Config file not found, using defaults")
	}
}

func main() {
	initConfig()

	port := viper.GetInt("server.port")
	workdir := "./workspace"
	os.MkdirAll(workdir, 0755)
	absWorkdir, _ := filepath.Abs(workdir)

	log.Printf("Workspace: %s", absWorkdir)

	http.HandleFunc("/ws", func(w http.ResponseWriter, r *http.Request) {
		handleWebSocket(w, r, absWorkdir)
	})

	addr := fmt.Sprintf(":%d", port)
	log.Printf("Server: http://0.0.0.0%s", addr)
	log.Fatal(http.ListenAndServe(addr, nil))
}

func handleWebSocket(w http.ResponseWriter, r *http.Request, workdir string) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer conn.Close()

	session := &Session{conn: conn, workdir: workdir, done: make(chan struct{})}

	pty, err := newPTY(workdir)
	if err != nil {
		log.Printf("PTY error: %v", err)
		return
	}
	session.pty = pty
	defer session.pty.Close()

	// 读取 PTY 输出并发送到客户端
	go func() {
		buf := make([]byte, 4096)
		for {
			n, err := session.pty.Read(buf)
			if err != nil {
				break
			}
			session.send(ServerMessage{Type: "terminal:output", Data: string(buf[:n])})
		}
	}()

	session.startFileWatcher()
	defer session.stopFileWatcher()

	session.send(ServerMessage{Type: "connected", Workdir: workdir})
	if files, err := buildFileTree(workdir, "/"); err == nil {
		session.send(ServerMessage{Type: "fs:tree", Files: files})
	}

	for {
		_, message, err := conn.ReadMessage()
		if err != nil {
			break
		}
		var msg ClientMessage
		if json.Unmarshal(message, &msg) == nil {
			session.handleMessage(msg)
		}
	}
}

func (s *Session) handleMessage(msg ClientMessage) {
	switch msg.Type {
	case "fs:list":
		if files, err := buildFileTree(s.workdir, "/"); err == nil {
			s.send(ServerMessage{Type: "fs:tree", Files: files})
		}
	case "fs:read":
		if content, err := os.ReadFile(filepath.Join(s.workdir, msg.Path)); err == nil {
			s.send(ServerMessage{Type: "fs:content", Path: msg.Path, Content: string(content)})
		} else {
			s.send(ServerMessage{Type: "fs:error", Path: msg.Path, Error: err.Error()})
		}
	case "fs:write":
		fullPath := filepath.Join(s.workdir, msg.Path)
		os.MkdirAll(filepath.Dir(fullPath), 0755)
		os.WriteFile(fullPath, []byte(msg.Content), 0644)
	case "fs:mkdir":
		os.MkdirAll(filepath.Join(s.workdir, msg.Path), 0755)
	case "fs:delete":
		os.RemoveAll(filepath.Join(s.workdir, msg.Path))
	case "terminal:input":
		if s.pty != nil {
			s.pty.Write([]byte(msg.Data))
		}
	case "terminal:resize":
		if s.pty != nil && msg.Cols > 0 && msg.Rows > 0 {
			s.pty.Resize(msg.Cols, msg.Rows)
		}
	}
}


func (s *Session) startFileWatcher() {
	watcher, err := fsnotify.NewWatcher()
	if err != nil {
		return
	}
	s.watcher = watcher

	filepath.Walk(s.workdir, func(path string, info os.FileInfo, err error) error {
		if err != nil || !info.IsDir() {
			return nil
		}
		if strings.HasPrefix(info.Name(), ".") || info.Name() == "node_modules" {
			return filepath.SkipDir
		}
		watcher.Add(path)
		return nil
	})

	var debounce *time.Timer
	var mu sync.Mutex

	go func() {
		for {
			select {
			case event, ok := <-watcher.Events:
				if !ok {
					return
				}
				if strings.Contains(event.Name, "/.") || strings.Contains(event.Name, "/node_modules") {
					continue
				}
				if event.Op&fsnotify.Create != 0 {
					if info, err := os.Stat(event.Name); err == nil && info.IsDir() {
						watcher.Add(event.Name)
					}
				}
				mu.Lock()
				if debounce != nil {
					debounce.Stop()
				}
				debounce = time.AfterFunc(200*time.Millisecond, func() {
					if files, err := buildFileTree(s.workdir, "/"); err == nil {
						s.send(ServerMessage{Type: "fs:tree", Files: files})
					}
				})
				mu.Unlock()
			case <-watcher.Errors:
			case <-s.done:
				return
			}
		}
	}()
}

func (s *Session) stopFileWatcher() {
	close(s.done)
	if s.watcher != nil {
		s.watcher.Close()
	}
}

func (s *Session) send(msg ServerMessage) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if data, err := json.Marshal(msg); err == nil {
		s.conn.WriteMessage(websocket.TextMessage, data)
	}
}

func buildFileTree(basePath, relativePath string) ([]*FileNode, error) {
	entries, err := os.ReadDir(filepath.Join(basePath, relativePath))
	if err != nil {
		return nil, err
	}

	var nodes []*FileNode
	for _, entry := range entries {
		if entry.Name()[0] == '.' || entry.Name() == "node_modules" {
			continue
		}
		node := &FileNode{Name: entry.Name(), Path: filepath.Join(relativePath, entry.Name())}
		if entry.IsDir() {
			node.Type = "directory"
			node.Children, _ = buildFileTree(basePath, node.Path)
		} else {
			node.Type = "file"
		}
		nodes = append(nodes, node)
	}

	sort.Slice(nodes, func(i, j int) bool {
		if nodes[i].Type != nodes[j].Type {
			return nodes[i].Type == "directory"
		}
		return nodes[i].Name < nodes[j].Name
	})
	return nodes, nil
}
