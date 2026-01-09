import { create } from 'zustand'
import type { FileNode, OpenFile } from '../types'

interface IDEState {
  // 文件树
  files: FileNode[]
  setFiles: (files: FileNode[]) => void

  // 打开的文件
  openFiles: OpenFile[]
  activeFilePath: string | null

  // 预览
  previewUrl: string | null
  setPreviewUrl: (url: string | null) => void

  // 操作
  openFile: (path: string, name: string, content: string) => void
  closeFile: (path: string) => void
  setActiveFilePath: (path: string | null) => void
  updateFileContent: (path: string, content: string) => void
  markFileSaved: (path: string) => void
}

export const useIDEStore = create<IDEState>((set, get) => ({
  files: [],
  setFiles: (files) => set({ files }),

  openFiles: [],
  activeFilePath: null,

  previewUrl: null,
  setPreviewUrl: (previewUrl) => set({ previewUrl }),

  openFile: (path, name, content) => {
    const { openFiles } = get()
    const exists = openFiles.find(f => f.path === path)
    if (exists) {
      set({ activeFilePath: path })
      return
    }
    set({
      openFiles: [...openFiles, { path, name, content, isDirty: false }],
      activeFilePath: path,
    })
  },

  closeFile: (path) => {
    const { openFiles, activeFilePath } = get()
    const newOpenFiles = openFiles.filter(f => f.path !== path)
    let newActivePath = activeFilePath

    if (activeFilePath === path) {
      newActivePath = newOpenFiles.length > 0
        ? newOpenFiles[newOpenFiles.length - 1].path
        : null
    }

    set({
      openFiles: newOpenFiles,
      activeFilePath: newActivePath,
    })
  },

  setActiveFilePath: (path) => set({ activeFilePath: path }),

  updateFileContent: (path, content) => {
    set(state => ({
      openFiles: state.openFiles.map(f =>
        f.path === path ? { ...f, content, isDirty: true } : f
      ),
    }))
  },

  markFileSaved: (path) => {
    set(state => ({
      openFiles: state.openFiles.map(f =>
        f.path === path ? { ...f, isDirty: false } : f
      ),
    }))
  },
}))
