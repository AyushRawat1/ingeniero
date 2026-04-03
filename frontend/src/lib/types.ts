export type TaskStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'AWAITING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'DONE'
  | 'FAILED'

export type TaskSource = 'JIRA' | 'MANUAL'

export interface Task {
  id: string
  title: string
  description: string
  status: TaskStatus
  source: TaskSource
  jira_ticket_id?: string
  jira_ticket_url?: string
  repo_url: string
  branch_name?: string
  pr_url?: string
  pr_number?: number
  user_id: string
  logs: string[]
  diff_summary?: string
  created_at: string
  updated_at: string
  error?: string
}

export interface User {
  id: string
  email?: string
  github_id?: string
  github_username?: string
  jira_url?: string
  jira_email?: string
}

export interface Repo {
  id: string
  full_name: string
  repo_url: string
  default_branch: string
  description?: string
  private?: boolean
  html_url?: string
}

export interface TaskCreate {
  title: string
  description: string
  repo_url: string
  jira_ticket_id?: string
}
