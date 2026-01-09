import { useState, useEffect, useCallback, useRef } from 'react'
import type { FileNode, ClientMessage, ServerMessage } from '../types'

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:50081/ws'

// 检测开发服务器 URL 的正则（Vite, Webpack, Next.js 等）
const DEV_SERVER_URL_REGEX = /https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0):\d+/

// 移除 ANSI 转义序列
const stripAnsi = (str: string) => str.replace(/\x1b\[[0-9;]*m/g, '')

export const useWorkspace = () => {
  const [files, setFiles] = useState<FileNode[]>([])
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [isConnecting, setIsConnecting] = useState(true)
  const wsRef = useRef<WebSocket | null>(null)
  const terminalCallbackRef = useRef<((data: string) => void) | null>(null)
  const fileContentCallbacksRef = useRef<Map<string, (content: string) => void>>(new Map())

  // 发送消息
  const send = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  // 连接 WebSocket
  useEffect(() => {
    const connect = () => {
      console.log('[WebSocket] Connecting to', WS_URL)
      const ws = new WebSocket(WS_URL)
      wsRef.current = ws

      ws.onopen = () => {
        console.log('[WebSocket] Connected')
        setIsConnected(true)
        setIsConnecting(false)
        // 请求文件列表
        send({ type: 'fs:list', path: '/' })
      }

      ws.onmessage = (event) => {
        const msg: ServerMessage = JSON.parse(event.data)

        switch (msg.type) {
          case 'connected':
            console.log('[WebSocket] Workdir:', msg.workdir)
            break

          case 'fs:tree':
            setFiles(msg.files)
            break

          case 'fs:content':
            const callback = fileContentCallbacksRef.current.get(msg.path)
            if (callback) {
              callback(msg.content)
              fileContentCallbacksRef.current.delete(msg.path)
            }
            break

          case 'terminal:output':
            terminalCallbackRef.current?.(msg.data)
            // 自动检测开发服务器 URL 并打开预览
            const cleanData = stripAnsi(msg.data)
            const match = cleanData.match(DEV_SERVER_URL_REGEX)
            if (match) {
              const url = match[0].replace('0.0.0.0', 'localhost')
              console.log('[Preview] Auto-detected dev server:', url)
              setPreviewUrl(url)
            }
            break

          case 'server:ready':
            console.log('[WebSocket] Server ready:', msg.url)
            setPreviewUrl(msg.url)
            break
        }
      }

      ws.onclose = () => {
        console.log('[WebSocket] Disconnected')
        setIsConnected(false)
        // 自动重连
        setTimeout(connect, 2000)
      }

      ws.onerror = (error) => {
        console.error('[WebSocket] Error:', error)
      }
    }

    connect()

    return () => {
      wsRef.current?.close()
    }
  }, [send])

  // 读取文件
  const readFile = useCallback((path: string): Promise<string> => {
    return new Promise((resolve) => {
      fileContentCallbacksRef.current.set(path, resolve)
      send({ type: 'fs:read', path })
    })
  }, [send])

  // 写入文件
  const writeFile = useCallback((path: string, content: string) => {
    send({ type: 'fs:write', path, content })
  }, [send])

  // 刷新文件列表
  const refreshFiles = useCallback(() => {
    send({ type: 'fs:list', path: '/' })
  }, [send])

  // 终端输入
  const terminalInput = useCallback((data: string) => {
    send({ type: 'terminal:input', data })
  }, [send])

  // 终端 resize
  const terminalResize = useCallback((cols: number, rows: number) => {
    send({ type: 'terminal:resize', cols, rows })
  }, [send])

  // 设置终端输出回调
  const onTerminalOutput = useCallback((callback: (data: string) => void) => {
    terminalCallbackRef.current = callback
  }, [])

  return {
    files,
    previewUrl,
    isConnected,
    isConnecting,
    readFile,
    writeFile,
    refreshFiles,
    terminalInput,
    terminalResize,
    onTerminalOutput,
  }
}
