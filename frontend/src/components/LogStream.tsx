'use client'

import { useEffect, useRef, useState } from 'react'
import { streamLogs } from '@/lib/api'

interface Props {
  taskId: string
  initialLogs: string[]
  isRunning: boolean
}

export default function LogStream({ taskId, initialLogs, isRunning }: Props) {
  const [logs, setLogs] = useState<string[]>(initialLogs)
  const [streaming, setStreaming] = useState(isRunning)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setLogs(initialLogs)
  }, [initialLogs])

  useEffect(() => {
    if (!isRunning) { setStreaming(false); return }

    setStreaming(true)
    const stop = streamLogs(
      taskId,
      (log) => setLogs((prev) => [...prev, log]),
      () => setStreaming(false),
    )
    return stop
  }, [taskId, isRunning])

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <div className="log-terminal h-80 overflow-y-auto select-text">
      {logs.length === 0 && (
        <span className="text-green-700">Waiting for agent to start...</span>
      )}
      {logs.map((line, i) => (
        <div key={i} className="whitespace-pre-wrap break-all">
          <span className="text-green-700 select-none">{'> '}</span>
          {line}
        </div>
      ))}
      {streaming && (
        <div>
          <span className="text-green-700">{'> '}</span>
          <span className="cursor-blink">▋</span>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  )
}
