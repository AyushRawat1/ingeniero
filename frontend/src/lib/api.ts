import { Task, TaskCreate, Repo, User } from './types'
import { getToken } from './auth'

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function req<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || 'Request failed')
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// Tasks
export const getTasks = (status?: string): Promise<Task[]> =>
  req(`/tasks${status ? `?status=${status}` : ''}`)

export const getTask = (id: string): Promise<Task> =>
  req(`/tasks/${id}`)

export const createTask = (data: TaskCreate): Promise<Task> =>
  req('/tasks/', { method: 'POST', body: JSON.stringify(data) })

export const approveTask = (id: string): Promise<{ ok: boolean }> =>
  req(`/tasks/${id}/approve`, { method: 'POST' })

export const rejectTask = (id: string): Promise<{ ok: boolean }> =>
  req(`/tasks/${id}/reject`, { method: 'POST' })

export const deleteTask = (id: string): Promise<void> =>
  req(`/tasks/${id}`, { method: 'DELETE' })

// Repos
export const getRepos = (): Promise<Repo[]> =>
  req('/repos/')

export const getGitHubRepos = (): Promise<Repo[]> =>
  req('/repos/github')

export const registerRepo = (data: { repo_url: string; full_name: string; default_branch: string }): Promise<Repo> =>
  req('/repos/', { method: 'POST', body: JSON.stringify(data) })

export const deleteRepo = (id: string): Promise<void> =>
  req(`/repos/${id}`, { method: 'DELETE' })

// Auth
export const getMe = (): Promise<User> =>
  req('/auth/me')

export const loginWithGitHub = (code: string): Promise<{ token: string; github_username: string }> =>
  req('/auth/github', { method: 'POST', body: JSON.stringify({ code }) })

export const saveIntegrations = (data: {
  jira_url?: string
  jira_email?: string
  jira_token?: string
  github_token?: string
}): Promise<{ ok: boolean }> =>
  req('/auth/me/integrations', { method: 'PUT', body: JSON.stringify(data) })

// SSE log streaming
export function streamLogs(taskId: string, onLog: (log: string) => void, onDone?: () => void): () => void {
  const token = getToken()
  const url = `${BASE}/tasks/${taskId}/logs${token ? `?token=${token}` : ''}`
  const es = new EventSource(url)

  es.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data)
      if (data.log) onLog(data.log)
      if (data.done) {
        onDone?.()
        es.close()
      }
    } catch {
      onLog(e.data)
    }
  }

  es.onerror = () => {
    es.close()
    onDone?.()
  }

  return () => es.close()
}
