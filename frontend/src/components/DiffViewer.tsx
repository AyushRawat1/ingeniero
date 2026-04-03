'use client'

import { ExternalLink } from 'lucide-react'

interface Props {
  diff?: string
  pr_url?: string
}

export default function DiffViewer({ diff, pr_url }: Props) {
  if (!diff) {
    return (
      <div className="text-sm text-slate-500 italic py-4">
        No diff available yet.
      </div>
    )
  }

  const lines = diff.split('\n')

  return (
    <div className="rounded-lg overflow-hidden border border-slate-800">
      {pr_url && (
        <div className="flex items-center justify-between px-3 py-2 bg-slate-900 border-b border-slate-800">
          <span className="text-xs text-slate-400">Code changes</span>
          <a
            href={pr_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
          >
            View on GitHub <ExternalLink size={11} />
          </a>
        </div>
      )}
      <div className="overflow-x-auto max-h-96 overflow-y-auto">
        <pre className="text-xs font-mono p-3 bg-slate-950">
          {lines.map((line, i) => {
            let cls = 'text-slate-400'
            if (line.startsWith('+++') || line.startsWith('---')) cls = 'diff-header font-semibold block px-1'
            else if (line.startsWith('@@')) cls = 'text-blue-400 block px-1'
            else if (line.startsWith('+')) cls = 'diff-add block px-1'
            else if (line.startsWith('-')) cls = 'diff-remove block px-1'
            return (
              <span key={i} className={cls}>
                {line}
                {'\n'}
              </span>
            )
          })}
        </pre>
      </div>
    </div>
  )
}
