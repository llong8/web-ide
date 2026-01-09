export interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileNode[]
}

export interface OpenFile {
  path: string
  name: string
  content: string
  isDirty: boolean
}

export interface IDEState {
  files: FileNode[]
  openFiles: OpenFile[]
  activeFilePath: string | null
  terminalOutput: string
  previewUrl: string | null
}

// WebSocket 消息类型
export type ClientMessage =
  | { type: 'fs:list'; path: string }
  | { type: 'fs:read'; path: string }
  | { type: 'fs:write'; path: string; content: string }
  | { type: 'fs:mkdir'; path: string }
  | { type: 'fs:delete'; path: string }
  | { type: 'terminal:input'; data: string }
  | { type: 'terminal:resize'; cols: number; rows: number }

export type ServerMessage =
  | { type: 'fs:tree'; files: FileNode[] }
  | { type: 'fs:content'; path: string; content: string }
  | { type: 'fs:error'; path: string; error: string }
  | { type: 'terminal:output'; data: string }
  | { type: 'server:ready'; port: number; url: string }
  | { type: 'connected'; workdir: string }
