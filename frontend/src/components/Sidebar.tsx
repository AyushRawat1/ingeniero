'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { LayoutDashboard, ListTodo, GitBranch, Settings, LogOut, Cpu } from 'lucide-react'
import { clearToken } from '@/lib/auth'
import { useEffect, useState } from 'react'
import { getMe } from '@/lib/api'
import type { User } from '@/lib/types'

const nav = [
  { href: '/',        label: 'Dashboard', icon: LayoutDashboard },
  { href: '/tasks',   label: 'Tasks',     icon: ListTodo },
  { href: '/repos',   label: 'Repos',     icon: GitBranch },
  { href: '/settings',label: 'Settings',  icon: Settings },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    getMe().then(setUser).catch(() => {})
  }, [])

  function logout() {
    clearToken()
    router.push('/auth/callback')
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-60 bg-slate-900 border-r border-slate-800 flex flex-col z-10">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-800">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
          <Cpu size={16} className="text-white" />
        </div>
        <span className="font-semibold text-white text-[15px] tracking-tight">Ingeniero</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href))
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? 'bg-slate-800 text-white font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon size={15} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="px-3 py-3 border-t border-slate-800">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center text-xs font-semibold text-slate-300 flex-shrink-0">
            {user?.github_username?.[0]?.toUpperCase() ?? '?'}
          </div>
          <span className="text-sm text-slate-300 truncate flex-1">{user?.github_username ?? '…'}</span>
          <button onClick={logout} className="text-slate-500 hover:text-slate-300 transition-colors">
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </aside>
  )
}
