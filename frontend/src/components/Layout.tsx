import { ResizablePanel } from './ResizablePanel'
import { FileTree } from './FileTree'
import { EditorTabs } from './EditorTabs'
import { Editor } from './Editor'
import { Terminal } from './Terminal'
import { Preview } from './Preview'
import { useIDEStore } from '../store'

interface WorkspaceAPI {
  readFile: (path: string) => Promise<string>
  writeFile: (path: string, content: string) => void
  terminalInput: (data: string) => void
  terminalResize: (cols: number, rows: number) => void
  onTerminalOutput: (callback: (data: string) => void) => void
}

interface LayoutProps {
  workspace: WorkspaceAPI
}

export const Layout = ({ workspace }: LayoutProps) => {
  const files = useIDEStore(state => state.files)
  const openFiles = useIDEStore(state => state.openFiles)
  const activeFilePath = useIDEStore(state => state.activeFilePath)
  const previewUrl = useIDEStore(state => state.previewUrl)
  const setPreviewUrl = useIDEStore(state => state.setPreviewUrl)
  const openFile = useIDEStore(state => state.openFile)
  const closeFile = useIDEStore(state => state.closeFile)
  const setActiveFilePath = useIDEStore(state => state.setActiveFilePath)
  const updateFileContent = useIDEStore(state => state.updateFileContent)
  const markFileSaved = useIDEStore(state => state.markFileSaved)

  const activeFile = openFiles.find(f => f.path === activeFilePath)

  return (
    <div className="h-full w-full">
      <ResizablePanel direction="horizontal" initialSize={200} minSize={150} maxSize={400}>
        {/* 左侧：文件树 */}
        <div className="h-full panel-border">
          <div className="h-8 px-3 flex items-center border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
            <span className="text-xs font-medium text-[var(--text-secondary)] uppercase">
              Files
            </span>
          </div>
          <div className="h-[calc(100%-2rem)] overflow-auto">
            <FileTree
              files={files}
              onFileSelect={async (path, name) => {
                const content = await workspace.readFile(path)
                openFile(path, name, content)
              }}
            />
          </div>
        </div>

        {/* 右侧：编辑器 + 终端 + 预览 */}
        <ResizablePanel direction="horizontal" initialSize={800} minSize={300}>
          {/* 中间：编辑器 + 终端 */}
          <ResizablePanel direction="vertical" initialSize={380} minSize={200}>
            {/* 编辑器区域 */}
            <div className="h-full panel-border">
              <EditorTabs
                openFiles={openFiles}
                activeFilePath={activeFilePath}
                onTabClick={setActiveFilePath}
                onTabClose={closeFile}
              />
              <div className="h-[calc(100%-2rem)]">
                <Editor
                  file={activeFile}
                  onChange={(content) => {
                    if (activeFilePath) {
                      updateFileContent(activeFilePath, content)
                    }
                  }}
                  onSave={(content) => {
                    if (activeFilePath) {
                      workspace.writeFile(activeFilePath, content)
                      markFileSaved(activeFilePath)
                    }
                  }}
                />
              </div>
            </div>

            {/* 终端区域 */}
            <div className="h-full panel-border">
              <div className="h-8 px-3 flex items-center border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
                <span className="text-xs font-medium text-[var(--text-secondary)] uppercase">
                  Terminal
                </span>
              </div>
              <div className="h-[calc(100%-2rem)]">
                <Terminal workspace={workspace} />
              </div>
            </div>
          </ResizablePanel>

          {/* 右侧：预览 */}
          <div className="h-full panel-border">
            <div className="h-8 px-3 flex items-center border-b border-[var(--border-color)] bg-[var(--bg-secondary)]">
              <span className="text-xs font-medium text-[var(--text-secondary)] uppercase">
                Preview
              </span>
            </div>
            <div className="h-[calc(100%-2rem)]">
              <Preview url={previewUrl} onUrlChange={setPreviewUrl} />
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanel>
    </div>
  )
}
