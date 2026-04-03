'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Plus, Cpu, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import Sidebar from '@/components/Sidebar'
import TaskCard from '@/components/TaskCard'
import CreateTaskModal from '@/components/CreateTaskModal'
import { getTasks, getRepos } from '@/lib/api'
import type { Task } from '@/lib/types'

export default function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false)
  const { data: tasks = [], mutate } = useSWR('tasks', () => getTasks(), { refreshInterval: 5000 })
  const { data: repos = [] } = useSWR('repos', getRepos)

  const stats = [
    { label: 'Total',    value: tasks.length,                                       icon: Cpu,          color: 'text-blue-400' },
    { label: 'Running',  value: tasks.filter(t => t.status === 'RUNNING').length,   icon: Clock,        color: 'text-blue-400' },
    { label: 'Review',   value: tasks.filter(t => t.status === 'AWAITING_APPROVAL').length, icon: AlertCircle, color: 'text-amber-400' },
    { label: 'Done',     value: tasks.filter(t => t.status === 'APPROVED' || t.status === 'DONE').length, icon: CheckCircle, color: 'text-green-400' },
  ]

  const recent = [...tasks].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 10)

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      <main className="flex-1 ml-60 overflow-y-auto">
        <div className="px-8 py-8 max-w-5xl">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-xl font-semibold text-white">Dashboard</h1>
              <p className="text-sm text-slate-500 mt-0.5">Your autonomous coding agent</p>
            </div>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
            >
              <Plus size={15} />
              New Task
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-8">
            {stats.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-500">{label}</span>
                  <Icon size={14} className={color} />
                </div>
                <p className="text-2xl font-semibold text-white">{value}</p>
              </div>
            ))}
          </div>

          {/* Recent tasks */}
          <div>
            <h2 className="text-sm font-medium text-slate-400 mb-4">Recent Tasks</h2>
            {recent.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4">
                  <Cpu size={24} className="text-slate-600" />
                </div>
                <h3 className="text-slate-300 font-medium mb-1">No tasks yet</h3>
                <p className="text-sm text-slate-500 mb-6 max-w-sm">
                  Assign your first task to Ingeniero and watch it write code autonomously.
                </p>
                <button
                  onClick={() => setModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors"
                >
                  <Plus size={14} />
                  Create your first task
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {recent.map(task => <TaskCard key={task.id} task={task} />)}
              </div>
            )}
          </div>
        </div>
      </main>

      <CreateTaskModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(t: Task) => { mutate(); }}
        repos={repos}
      />
    </div>
  )
}
