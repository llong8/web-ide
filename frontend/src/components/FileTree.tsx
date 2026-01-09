import { useState } from 'react'
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  File,
  FileCode,
  FileJson,
  FileText,
  FileImage,
  Settings,
  Package,
} from 'lucide-react'
import type { FileNode } from '../types'

interface FileTreeProps {
  files: FileNode[]
  onFileSelect: (path: string, name: string) => void
}

interface FileTreeItemProps {
  node: FileNode
  depth: number
  onFileSelect: (path: string, name: string) => void
}

const getFileIcon = (name: string) => {
  const ext = name.split('.').pop()?.toLowerCase()
  const iconProps = { size: 16, className: 'flex-shrink-0' }

  switch (ext) {
    case 'ts':
    case 'tsx':
      return <FileCode {...iconProps} className="text-blue-500" />
    case 'js':
    case 'jsx':
      return <FileCode {...iconProps} className="text-yellow-500" />
    case 'json':
      return <FileJson {...iconProps} className="text-yellow-600" />
    case 'md':
    case 'txt':
      return <FileText {...iconProps} className="text-gray-500" />
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
      return <FileImage {...iconProps} className="text-purple-500" />
    case 'css':
    case 'scss':
    case 'less':
      return <FileCode {...iconProps} className="text-pink-500" />
    case 'html':
      return <FileCode {...iconProps} className="text-orange-500" />
    case 'yaml':
    case 'yml':
    case 'toml':
      return <Settings {...iconProps} className="text-gray-600" />
    default:
      if (name === 'package.json') return <Package {...iconProps} className="text-green-600" />
      return <File {...iconProps} className="text-gray-400" />
  }
}

const FileTreeItem = ({ node, depth, onFileSelect }: FileTreeItemProps) => {
  const [isOpen, setIsOpen] = useState(true)
  const isDirectory = node.type === 'directory'

  return (
    <div>
      <div
        className="flex items-center h-7 px-2 cursor-pointer hover:bg-gray-100"
        style={{ paddingLeft: depth * 12 + 8 }}
        onClick={() => {
          if (isDirectory) {
            setIsOpen(!isOpen)
          } else {
            onFileSelect(node.path, node.name)
          }
        }}
      >
        <span className="w-4 h-4 mr-1 flex items-center justify-center text-gray-500">
          {isDirectory ? (
            isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : null}
        </span>
        <span className="mr-2 flex items-center">
          {isDirectory ? (
            isOpen ? (
              <FolderOpen size={16} className="text-yellow-500" />
            ) : (
              <Folder size={16} className="text-yellow-500" />
            )
          ) : (
            getFileIcon(node.name)
          )}
        </span>
        <span className="text-sm truncate">{node.name}</span>
      </div>
      {isDirectory && isOpen && node.children && (
        <div>
          {node.children.map(child => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              onFileSelect={onFileSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export const FileTree = ({ files, onFileSelect }: FileTreeProps) => {
  if (!files || files.length === 0) {
    return (
      <div className="p-4 text-sm text-gray-500">
        No files found
      </div>
    )
  }

  return (
    <div className="py-1">
      {files.map(node => (
        <FileTreeItem
          key={node.path}
          node={node}
          depth={0}
          onFileSelect={onFileSelect}
        />
      ))}
    </div>
  )
}
