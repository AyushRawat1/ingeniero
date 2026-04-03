'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, GitBranch, ExternalLink, AlertCircle } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import Sidebar from '@/components/Sidebar'
import LogStream from '@/components/LogStream'
import DiffViewer from '@/components/DiffViewer'
import PRStatus from '@/components/PRStatus'
import { getTask, approveTask, rejectTask } from '@/lib/api'

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  QUEUED:            { label: 'Queued',        className: 'bg-slate-700 text-slate-300' },
  RUNNING:           { label: 'Running',       className: 'bg-blue-900 text-blue-300' },
  AWAITING_APPROVAL: { label: 'Needs Review',  className: 'bg-amber-900 text-amber-300' },
  APPROVED:          { label: 'Merged',        className: 'bg-green-900 text-green-300' },
  REJECTED:          { label: 'Rejected',      className: 'bg-red-900 text-red-300' },
  DONE:              { label: 'Done',          className: 'bg-green-900 text-green-300' },
  FAILED:            { label: 'Failed',        className: 'bg-red-900 text-red-300' },
}

export default function TaskDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()

  const isActive = (status: string) => status === 'RUNNING' || status === 'QUEUED'

  const { data: task, mutate } = useSWR(
    id ? `task-${id}` : null,
    () => getTask(id),
    { refreshInterval: (data) => (data && isActive(data.status) ? 3000 : 0) }
  )

  async function handleApprove() {
    await approveTask(id)
    mutate()
  }

  async function handleReject() {
    await rejectTask(id)
    mutate()
  }

  if (!task) {
    return (
      <div className="flex h-screen">
        <Sidebar />
        <main className="flex-1 ml-60 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </main>
      </div>
    )
  }

  const cfg = STATUS_CONFIG[task.status] || { label: task.status, className: 'bg-slate-700 text-slate-300' }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="px-8 py-8 max-w-6xl">
          {/* Back + header */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-300 mb-6 transition-colors"
          >
            <ArrowLeft size={14} /> Back
          </button>

          <div className="flex items-start justify-between gap-4 mb-8">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${cfg.className}`}>
                  {cfg.label}
                </span>
                {task.jira_ticket_id && (
                  <a
                    href={task.jira_ticket_url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded hover:text-slate-200 flex items-center gap-1"
                  >
                    {task.jira_ticket_id} <ExternalLink size={9} />
                  </a>
                )}
              </div>
              <h1 className="text-lg font-semibold text-white">{task.title}</h1>
            </div>
          </div>

          {/* Error banner */}
          {task.error && (
            <div className="flex items-start gap-3 bg-red-950 border border-red-900 rounded-xl p-4 mb-6">
              <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-300 mb-0.5">Agent Error</p>
                <p className="text-xs text-red-400 font-mono whitespace-pre-wrap">{task.error}</p>
              </div>
            </div>
          )}

          {/* Two-column layout */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left — logs (60%) */}
            <div className="lg:col-span-3 space-y-4">
              <div>
                <h2 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Agent Log</h2>
                <LogStream
                  taskId={task.id}
                  initialLogs={task.logs}
                  isRunning={isActive(task.status)}
                />
              </div>

              {task.diff_summary && (
                <div>
                  <h2 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Code Changes</h2>
                  <DiffViewer diff={task.diff_summary} pr_url={task.pr_url} />
                </div>
              )}

              {task.description && (
                <div>
                  <h2 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Description</h2>
                  <p className="text-sm text-slate-400 whitespace-pre-wrap leading-relaxed">{task.description}</p>
                </div>
              )}
            </div>

            {/* Right — PR + metadata (40%) */}
            <div className="lg:col-span-2 space-y-5">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <h2 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-4">Pull Request</h2>
                <PRStatus
                  pr_url={task.pr_url}
                  pr_number={task.pr_number}
                  status={task.status}
                  onApprove={handleApprove}
                  onReject={handleReject}
                />
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <h2 className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-4">Details</h2>

                <div className="flex items-center gap-2 text-sm">
                  <GitBranch size={13} className="text-slate-500 flex-shrink-0" />
                  <span className="text-slate-400 truncate font-mono text-xs">
                    {task.branch_name || '—'}
                  </span>
                </div>

                <div className="text-xs text-slate-500 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Source</span>
                    <span className="text-slate-400">{task.source}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Created</span>
                    <span className="text-slate-400">
                      {formatDistanceToNow(new Date(task.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Updated</span>
                    <span className="text-slate-400">
                      {formatDistanceToNow(new Date(task.updated_at), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Repository</span>
                    <a
                      href={task.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 flex items-center gap-1 truncate max-w-[160px]"
                    >
                      {task.repo_url.split('/').slice(-2).join('/')}
                      <ExternalLink size={10} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
