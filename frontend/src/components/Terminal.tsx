import { useEffect, useRef } from 'react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'

interface WorkspaceAPI {
  terminalInput: (data: string) => void
  terminalResize: (cols: number, rows: number) => void
  onTerminalOutput: (callback: (data: string) => void) => void
}

interface TerminalProps {
  workspace: WorkspaceAPI
}

export const Terminal = ({ workspace }: TerminalProps) => {
  const terminalRef = useRef<HTMLDivElement>(null)
  const xtermRef = useRef<XTerm | null>(null)
  const fitAddonRef = useRef<FitAddon | null>(null)

  useEffect(() => {
    if (!terminalRef.current || xtermRef.current) return

    const xterm = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: '#1a1a1a',
        foreground: '#d4d4d4',
        cursor: '#d4d4d4',
      },
    })

    const fitAddon = new FitAddon()
    xterm.loadAddon(fitAddon)

    xterm.open(terminalRef.current)
    fitAddon.fit()

    xtermRef.current = xterm
    fitAddonRef.current = fitAddon

    // 发送初始 resize
    workspace.terminalResize(xterm.cols, xterm.rows)

    // 终端输入 → WebSocket
    xterm.onData((data) => {
      workspace.terminalInput(data)
    })

    // WebSocket 输出 → 终端
    workspace.onTerminalOutput((data) => {
      xterm.write(data)
    })

    // 监听窗口大小变化
    const handleResize = () => {
      fitAddon.fit()
      workspace.terminalResize(xterm.cols, xterm.rows)
    }
    window.addEventListener('resize', handleResize)

    // ResizeObserver 监听容器大小变化
    const resizeObserver = new ResizeObserver(() => {
      fitAddon.fit()
      workspace.terminalResize(xterm.cols, xterm.rows)
    })
    resizeObserver.observe(terminalRef.current)

    return () => {
      window.removeEventListener('resize', handleResize)
      resizeObserver.disconnect()
      xterm.dispose()
      xtermRef.current = null
    }
  }, [workspace])

  return (
    <div ref={terminalRef} className="h-full w-full" />
  )
}
