'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Plus } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import TaskCard from '@/components/TaskCard'
import CreateTaskModal from '@/components/CreateTaskModal'
import { getTasks, getRepos } from '@/lib/api'
import type { Task, TaskStatus } from '@/lib/types'

const FILTERS: { label: string; value: string | null }[] = [
  { label: 'All',             value: null },
  { label: 'Queued',          value: 'QUEUED' },
  { label: 'Running',         value: 'RUNNING' },
  { label: 'Needs Review',    value: 'AWAITING_APPROVAL' },
  { label: 'Done',            value: 'APPROVED' },
  { label: 'Failed',          value: 'FAILED' },
]

export default function TasksPage() {
  const [filter, setFilter] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const { data: tasks = [], mutate } = useSWR(['tasks', filter], () => getTasks(filter ?? undefined), { refreshInterval: 5000 })
  const { data: repos = [] } = useSWR('repos', getRepos)

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="px-8 py-8 max-w-5xl">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-xl font-semibold text-white">Tasks</h1>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <Plus size={15} />
              New Task
            </button>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-1 mb-6 border-b border-slate-800 pb-0">
            {FILTERS.map(f => (
              <button
                key={f.label}
                onClick={() => setFilter(f.value)}
                className={`px-3 py-2 text-sm transition-colors border-b-2 -mb-px ${
                  filter === f.value
                    ? 'text-white border-blue-500'
                    : 'text-slate-500 border-transparent hover:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500 py-12 text-center">No tasks found.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {tasks.map(task => <TaskCard key={task.id} task={task} />)}
            </div>
          )}
        </div>
      </main>

      <CreateTaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => mutate()}
        repos={repos}
      />
    </div>
  )
}
