import { useEffect } from 'react'
import { Layout } from './components/Layout'
import { useWorkspace } from './hooks/useWorkspace'
import { useIDEStore } from './store'

const App = () => {
  const workspace = useWorkspace()
  const { files, previewUrl, isConnecting } = workspace
  const setFiles = useIDEStore(state => state.setFiles)
  const setPreviewUrl = useIDEStore(state => state.setPreviewUrl)

  // 同步文件树
  useEffect(() => {
    setFiles(files)
  }, [files, setFiles])

  // 同步预览 URL
  useEffect(() => {
    setPreviewUrl(previewUrl)
  }, [previewUrl, setPreviewUrl])

  if (isConnecting) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4 text-lg">Connecting to workspace...</div>
          <div className="text-sm text-gray-500">
            Please make sure the backend server is running
          </div>
        </div>
      </div>
    )
  }

  return <Layout workspace={workspace} />
}

export default App
