'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { GitBranch, Plus, Trash2, Lock, Globe } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import { getRepos, getGitHubRepos, registerRepo, deleteRepo } from '@/lib/api'
import type { Repo } from '@/lib/types'

export default function ReposPage() {
  const { data: repos = [], mutate } = useSWR('repos', getRepos)
  const [adding, setAdding] = useState(false)
  const [repoUrl, setRepoUrl] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!repoUrl.trim()) return
    setSaving(true)
    try {
      // Parse full_name from URL
      const parts = repoUrl.replace(/\.git$/, '').split('github.com/')
      const full_name = parts[1] || repoUrl
      await registerRepo({ repo_url: repoUrl.trim(), full_name, default_branch: 'main' })
      mutate()
      setRepoUrl('')
      setAdding(false)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(repo: Repo) {
    if (!confirm(`Remove ${repo.full_name}?`)) return
    await deleteRepo(repo.id)
    mutate()
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="px-8 py-8 max-w-3xl">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-xl font-semibold text-white">Repositories</h1>
            <button
              onClick={() => setAdding(!adding)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <Plus size={15} />
              Connect Repo
            </button>
          </div>

          {adding && (
            <form onSubmit={handleAdd} className="bg-slate-900 border border-slate-700 rounded-xl p-5 mb-6 space-y-3">
              <label className="block text-xs font-medium text-slate-400">GitHub Repository URL</label>
              <div className="flex gap-2">
                <input
                  value={repoUrl}
                  onChange={e => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo"
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
                >
                  {saving ? 'Adding…' : 'Add'}
                </button>
              </div>
            </form>
          )}

          {repos.length === 0 ? (
            <div className="text-center py-20">
              <GitBranch size={32} className="text-slate-700 mx-auto mb-4" />
              <p className="text-slate-500 text-sm">No repositories connected yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {repos.map((repo) => (
                <div key={repo.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center flex-shrink-0">
                    <GitBranch size={15} className="text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white truncate">{repo.full_name}</span>
                      {repo.private ? (
                        <Lock size={11} className="text-slate-500 flex-shrink-0" />
                      ) : (
                        <Globe size={11} className="text-slate-500 flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {repo.description || `Default branch: ${repo.default_branch}`}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(repo)}
                    className="text-slate-600 hover:text-red-400 transition-colors flex-shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
