'use client'

import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import { createTask } from '@/lib/api'
import type { Repo, Task } from '@/lib/types'

interface Props {
  isOpen: boolean
  onClose: () => void
  onCreated: (task: Task) => void
  repos: Repo[]
}

export default function CreateTaskModal({ isOpen, onClose, onCreated, repos }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [repoUrl, setRepoUrl] = useState('')
  const [jiraTicketId, setJiraTicketId] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !description.trim() || !repoUrl.trim()) {
      setError('Title, description, and repository are required.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const task = await createTask({
        title: title.trim(),
        description: description.trim(),
        repo_url: repoUrl.trim(),
        jira_ticket_id: jiraTicketId.trim() || undefined,
      })
      onCreated(task)
      onClose()
      setTitle(''); setDescription(''); setRepoUrl(''); setJiraTicketId('')
    } catch (err: any) {
      setError(err.message || 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 className="text-base font-semibold text-white">New Task</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Add user authentication to the API"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Description <span className="text-slate-600">(be specific)</span>
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add JWT authentication middleware to all /api/v1/* routes. Use the existing User model in src/models/user.py. Tokens should expire in 24h. Add tests in tests/test_auth.py."
              rows={5}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Repository</label>
            {repos.length > 0 ? (
              <select
                value={repoUrl}
                onChange={e => setRepoUrl(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-blue-500 transition-colors"
              >
                <option value="">Select a repository…</option>
                {repos.map(r => (
                  <option key={r.full_name} value={r.repo_url || r.full_name}>
                    {r.full_name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={repoUrl}
                onChange={e => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
              />
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Jira Ticket <span className="text-slate-600">(optional)</span>
            </label>
            <input
              value={jiraTicketId}
              onChange={e => setJiraTicketId(e.target.value)}
              placeholder="ENG-123"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
            >
              {loading && <Loader2 size={13} className="animate-spin" />}
              Run Agent
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
