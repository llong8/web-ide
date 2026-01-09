import MonacoEditor from '@monaco-editor/react'
import { useCallback, useRef } from 'react'
import type { OpenFile } from '../types'

interface EditorProps {
  file: OpenFile | undefined
  onChange: (content: string) => void
  onSave: (content: string) => void
}

const getLanguage = (filename: string): string => {
  const ext = filename.split('.').pop()?.toLowerCase()
  const languageMap: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascript',
    ts: 'typescript',
    tsx: 'typescript',
    json: 'json',
    html: 'html',
    css: 'css',
    md: 'markdown',
    vue: 'vue',
    svelte: 'svelte',
  }
  return languageMap[ext || ''] || 'plaintext'
}

export const Editor = ({ file, onChange, onSave }: EditorProps) => {
  const editorRef = useRef<unknown>(null)

  const handleEditorMount = useCallback((editor: unknown) => {
    editorRef.current = editor

    // 添加 Ctrl+S 保存快捷键
    const monacoEditor = editor as { addCommand: (keybinding: number, handler: () => void) => void }
    monacoEditor.addCommand(
      // Monaco KeyMod.CtrlCmd | KeyCode.KeyS
      2048 | 49, // CtrlCmd + S
      () => {
        if (file) {
          onSave(file.content)
        }
      }
    )
  }, [file, onSave])

  if (!file) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        Select a file to edit
      </div>
    )
  }

  return (
    <MonacoEditor
      height="100%"
      language={getLanguage(file.name)}
      value={file.content}
      onChange={(value) => onChange(value || '')}
      onMount={handleEditorMount}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineNumbers: 'on',
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        wordWrap: 'on',
      }}
      theme="vs-light"
    />
  )
}
