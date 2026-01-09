import { useState } from 'react'

interface PreviewProps {
  url: string | null
  onUrlChange: (url: string | null) => void
}

export const Preview = ({ url, onUrlChange }: PreviewProps) => {
  const [inputUrl, setInputUrl] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputUrl.trim()) {
      // 自动补全 http://
      let finalUrl = inputUrl.trim()
      if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
        finalUrl = 'http://' + finalUrl
      }
      onUrlChange(finalUrl)
    }
  }

  const handleClear = () => {
    onUrlChange(null)
    setInputUrl('')
  }

  return (
    <div className="h-full flex flex-col">
      {/* URL 输入栏 */}
      <form onSubmit={handleSubmit} className="flex gap-2 p-2 border-b border-[var(--border-color)]">
        <input
          type="text"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          placeholder="http://localhost:5173"
          className="flex-1 px-2 py-1 text-sm border border-[var(--border-color)] rounded bg-[var(--bg-primary)] text-[var(--text-primary)]"
        />
        <button
          type="submit"
          className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Go
        </button>
        {url && (
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Clear
          </button>
        )}
      </form>

      {/* 预览区域 */}
      <div className="flex-1 relative">
        {url ? (
          <iframe
            src={url}
            className="h-full w-full border-0"
            title="Preview"
          />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500 text-sm">
            <div className="text-center">
              <div className="mb-2">No preview URL</div>
              <div className="text-xs">
                Enter a URL above to preview
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
