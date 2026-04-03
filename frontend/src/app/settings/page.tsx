'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { CheckCircle, Copy } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import { getMe, saveIntegrations } from '@/lib/api'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function SettingsPage() {
  const { data: user } = useSWR('me', getMe)

  const [jiraUrl, setJiraUrl] = useState('')
  const [jiraEmail, setJiraEmail] = useState('')
  const [jiraToken, setJiraToken] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (user) {
      setJiraUrl(user.jira_url || '')
      setJiraEmail(user.jira_email || '')
    }
  }, [user])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    try {
      await saveIntegrations({ jira_url: jiraUrl, jira_email: jiraEmail, jira_token: jiraToken || undefined })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  const webhookUrl = `${API_URL}/webhooks/jira`

  function copyWebhook() {
    navigator.clipboard.writeText(webhookUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="px-8 py-8 max-w-2xl">
          <h1 className="text-xl font-semibold text-white mb-8">Settings</h1>

          {/* GitHub */}
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
            <h2 className="text-sm font-semibold text-white mb-4">GitHub</h2>
            {user?.github_username ? (
              <div className="flex items-center gap-3">
                <CheckCircle size={16} className="text-green-400" />
                <span className="text-sm text-slate-300">
                  Connected as <span className="font-mono text-white">@{user.github_username}</span>
                </span>
              </div>
            ) : (
              <a
                href={`https://github.com/login/oauth/authorize?client_id=${process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID}&scope=repo`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-white transition-colors"
              >
                Connect GitHub
              </a>
            )}
          </section>

          {/* Jira */}
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
            <h2 className="text-sm font-semibold text-white mb-1">Jira</h2>
            <p className="text-xs text-slate-500 mb-5">
              Create an API token at{' '}
              <a href="https://id.atlassian.com/manage-profile/security/api-tokens"
                target="_blank" rel="noopener noreferrer"
                className="text-blue-400 hover:underline">
                id.atlassian.com
              </a>
            </p>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Jira URL</label>
                <input
                  value={jiraUrl}
                  onChange={e => setJiraUrl(e.target.value)}
                  placeholder="https://yourcompany.atlassian.net"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Email</label>
                <input
                  value={jiraEmail}
                  onChange={e => setJiraEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">API Token</label>
                <input
                  type="password"
                  value={jiraToken}
                  onChange={e => setJiraToken(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save'}
                </button>
                {saved && (
                  <span className="flex items-center gap-1.5 text-sm text-green-400">
                    <CheckCircle size={14} /> Saved
                  </span>
                )}
              </div>
            </form>
          </section>

          {/* Jira Webhook setup */}
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-sm font-semibold text-white mb-1">Jira Webhook</h2>
            <p className="text-xs text-slate-500 mb-4">
              To auto-trigger Ingeniero when a ticket is assigned to the bot account, add this webhook in{' '}
              <span className="text-slate-300">Jira → Project Settings → Webhooks</span>.
            </p>
            <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2">
              <code className="text-xs font-mono text-slate-300 flex-1 truncate">{webhookUrl}</code>
              <button
                onClick={copyWebhook}
                className="text-slate-500 hover:text-slate-300 transition-colors flex-shrink-0"
              >
                {copied ? <CheckCircle size={14} className="text-green-400" /> : <Copy size={14} />}
              </button>
            </div>
            <p className="text-xs text-slate-600 mt-2">Events to subscribe: <span className="text-slate-500">Issue Updated, Issue Created</span></p>
          </section>
        </div>
      </main>
    </div>
  )
}
