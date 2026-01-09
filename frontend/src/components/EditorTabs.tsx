import type { OpenFile } from '../types'

interface EditorTabsProps {
  openFiles: OpenFile[]
  activeFilePath: string | null
  onTabClick: (path: string) => void
  onTabClose: (path: string) => void
}

export const EditorTabs = ({
  openFiles,
  activeFilePath,
  onTabClick,
  onTabClose,
}: EditorTabsProps) => {
  if (openFiles.length === 0) {
    return (
      <div className="h-8 border-b border-[var(--border-color)] bg-[var(--bg-secondary)]" />
    )
  }

  return (
    <div className="h-8 flex border-b border-[var(--border-color)] bg-[var(--bg-secondary)] overflow-x-auto">
      {openFiles.map(file => {
        const isActive = file.path === activeFilePath

        return (
          <div
            key={file.path}
            className={`
              flex items-center h-full px-3 border-r border-[var(--border-color)]
              cursor-pointer select-none whitespace-nowrap
              ${isActive ? 'bg-white' : 'hover:bg-gray-100'}
            `}
            onClick={() => onTabClick(file.path)}
          >
            <span className="text-sm">
              {file.isDirty && <span className="text-blue-500 mr-1">●</span>}
              {file.name}
            </span>
            <button
              className="ml-2 w-4 h-4 flex items-center justify-center rounded hover:bg-gray-200 text-gray-500"
              onClick={(e) => {
                e.stopPropagation()
                onTabClose(file.path)
              }}
            >
              ×
            </button>
          </div>
        )
      })}
    </div>
  )
}
