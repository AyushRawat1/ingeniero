'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Cpu } from 'lucide-react'
import { loginWithGitHub } from '@/lib/api'
import { setToken, isLoggedIn } from '@/lib/auth'

export default function AuthCallbackPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [status, setStatus] = useState('Authenticating with GitHub…')
  const [error, setError] = useState('')

  useEffect(() => {
    const code = params.get('code')

    if (!code) {
      // No code — show login button
      if (isLoggedIn()) {
        router.push('/')
      } else {
        setStatus('')
      }
      return
    }

    loginWithGitHub(code)
      .then(({ token }) => {
        setToken(token)
        setStatus('Logged in! Redirecting…')
        setTimeout(() => router.push('/'), 800)
      })
      .catch((err) => {
        setError(err.message || 'Authentication failed')
        setStatus('')
      })
  }, [])

  const githubOAuthUrl = `https://github.com/login/oauth/authorize?client_id=${
    process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID || ''
  }&scope=repo`

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center mx-auto mb-6">
          <Cpu size={26} className="text-white" />
        </div>
        <h1 className="text-2xl font-semibold text-white mb-2">Ingeniero</h1>
        <p className="text-slate-500 text-sm mb-8">Autonomous coding agent</p>

        {status && (
          <div className="flex items-center gap-2 text-sm text-slate-400 justify-center">
            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            {status}
          </div>
        )}

        {error && (
          <p className="text-sm text-red-400 mb-6">{error}</p>
        )}

        {!status && (
          <a
            href={githubOAuthUrl}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-100 text-slate-900 text-sm font-semibold transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            Sign in with GitHub
          </a>
        )}
      </div>
    </div>
  )
}
