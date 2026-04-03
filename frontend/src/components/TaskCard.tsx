'use client'

import { useRouter } from 'next/navigation'
import { formatDistanceToNow } from 'date-fns'
import { GitBranch, ExternalLink, Loader2 } from 'lucide-react'
import type { Task, TaskStatus } from '@/lib/types'

const STATUS_CONFIG: Record<TaskStatus, { label: string; className: string }> = {
  QUEUED:            { label: 'Queued',           className: 'bg-slate-700 text-slate-300' },
  RUNNING:           { label: 'Running',          className: 'bg-blue-900 text-blue-300 badge-running' },
  AWAITING_APPROVAL: { label: 'Needs Review',     className: 'bg-amber-900 text-amber-300' },
  APPROVED:          { label: 'Approved',         className: 'bg-green-900 text-green-300' },
  REJECTED:          { label: 'Rejected',         className: 'bg-red-900 text-red-300' },
  DONE:              { label: 'Done',             className: 'bg-green-900 text-green-300' },
  FAILED:            { label: 'Failed',           className: 'bg-red-900 text-red-300' },
}

export default function TaskCard({ task }: { task: Task }) {
  const router = useRouter()
  const cfg = STATUS_CONFIG[task.status]
  const repoName = task.repo_url.split('/').slice(-2).join('/')

  return (
    <div
      onClick={() => router.push(`/tasks/${task.id}`)}
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 cursor-pointer hover:border-slate-600 hover:bg-slate-800/50 transition-all group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-sm font-medium text-slate-100 leading-snug line-clamp-2 group-hover:text-white transition-colors">
          {task.title}
        </h3>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {task.status === 'RUNNING' && <Loader2 size={12} className="text-blue-400 animate-spin" />}
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${cfg.className}`}>
            {cfg.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <GitBranch size={11} />
          {repoName}
        </span>
        {task.jira_ticket_id && (
          <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono text-[11px]">
            {task.jira_ticket_id}
          </span>
        )}
        <span className="ml-auto">
          {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
        </span>
      </div>

      {task.status === 'AWAITING_APPROVAL' && (
        <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-amber-400">PR ready for review</span>
          <span className="text-xs text-slate-400 flex items-center gap-1">
            Review <ExternalLink size={10} />
          </span>
        </div>
      )}
    </div>
  )
}
