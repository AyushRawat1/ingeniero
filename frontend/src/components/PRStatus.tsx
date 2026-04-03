'use client'

import { useState } from 'react'
import { CheckCircle, XCircle, GitPullRequest, Loader2, ExternalLink } from 'lucide-react'
import type { TaskStatus } from '@/lib/types'

interface Props {
  pr_url?: string
  pr_number?: number
  status: TaskStatus
  onApprove: () => Promise<void>
  onReject: () => Promise<void>
}

export default function PRStatus({ pr_url, pr_number, status, onApprove, onReject }: Props) {
  const [loading, setLoading] = useState<'approve' | 'reject' | null>(null)
  const [confirmReject, setConfirmReject] = useState(false)

  async function handleApprove() {
    setLoading('approve')
    try { await onApprove() } finally { setLoading(null) }
  }

  async function handleReject() {
    if (!confirmReject) { setConfirmReject(true); return }
    setLoading('reject')
    try { await onReject() } finally { setLoading(null); setConfirmReject(false) }
  }

  if (status === 'RUNNING' || status === 'QUEUED') {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 size={14} className="animate-spin" />
        PR will be created when agent finishes
      </div>
    )
  }

  if (status === 'APPROVED') {
    return (
      <div className="flex items-center gap-2">
        <CheckCircle size={16} className="text-green-400" />
        <span className="text-sm text-green-400 font-medium">Merged</span>
        {pr_url && (
          <a href={pr_url} target="_blank" rel="noopener noreferrer"
            className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1">
            PR #{pr_number} <ExternalLink size={10} />
          </a>
        )}
      </div>
    )
  }

  if (status === 'REJECTED') {
    return (
      <div className="flex items-center gap-2 text-sm text-red-400">
        <XCircle size={16} />
        Rejected
      </div>
    )
  }

  if (status === 'AWAITING_APPROVAL') {
    return (
      <div className="space-y-3">
        {pr_url && (
          <a href={pr_url} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300">
            <GitPullRequest size={14} />
            PR #{pr_number} — view on GitHub
            <ExternalLink size={11} />
          </a>
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={handleApprove}
            disabled={!!loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-green-700 hover:bg-green-600 text-white text-sm font-medium transition-colors disabled:opacity-60"
          >
            {loading === 'approve' ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
            Approve & Merge
          </button>
          <button
            onClick={handleReject}
            disabled={!!loading}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors disabled:opacity-60 ${
              confirmReject
                ? 'bg-red-700 hover:bg-red-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            {loading === 'reject' ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
            {confirmReject ? 'Confirm Reject' : 'Reject'}
          </button>
          {confirmReject && (
            <button onClick={() => setConfirmReject(false)} className="text-xs text-slate-500 hover:text-slate-300">
              Cancel
            </button>
          )}
        </div>
      </div>
    )
  }

  return null
}
