import { useState, useCallback, useRef, useEffect } from 'react'

interface ResizablePanelProps {
  direction: 'horizontal' | 'vertical'
  initialSize: number
  minSize?: number
  maxSize?: number
  children: [React.ReactNode, React.ReactNode]
}

export const ResizablePanel = ({
  direction,
  initialSize,
  minSize = 100,
  maxSize = Infinity,
  children,
}: ResizablePanelProps) => {
  const [size, setSize] = useState(initialSize)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)

  const handleMouseDown = useCallback(() => {
    isDragging.current = true
    document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
  }, [direction])

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !containerRef.current) return

      const rect = containerRef.current.getBoundingClientRect()
      let newSize: number

      if (direction === 'horizontal') {
        newSize = e.clientX - rect.left
      } else {
        newSize = e.clientY - rect.top
      }

      newSize = Math.max(minSize, Math.min(maxSize, newSize))
      setSize(newSize)
    }

    const handleMouseUp = () => {
      isDragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [direction, minSize, maxSize])

  const isHorizontal = direction === 'horizontal'

  return (
    <div
      ref={containerRef}
      className={`flex ${isHorizontal ? 'flex-row' : 'flex-col'} h-full w-full`}
    >
      <div
        style={{
          [isHorizontal ? 'width' : 'height']: size,
          flexShrink: 0,
        }}
        className="overflow-hidden"
      >
        {children[0]}
      </div>

      <div
        className={`resizer ${isHorizontal ? 'resizer-horizontal' : 'resizer-vertical'}`}
        onMouseDown={handleMouseDown}
      />

      <div className="flex-1 overflow-hidden">
        {children[1]}
      </div>
    </div>
  )
}
