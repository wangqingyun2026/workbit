'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { LayoutDashboard, Building2, FolderKanban, ClipboardCheck, CheckSquare, Calendar, BarChart3, Bell, Settings, ScrollText } from 'lucide-react'

const NAV_ITEMS = [
  { href: '/dashboard', label: '工作台', icon: LayoutDashboard },
  { href: '/org', label: '组织架构', icon: Building2 },
  { href: '/projects', label: '项目', icon: FolderKanban },
  { href: '/approvals', label: '待我审批', icon: ClipboardCheck },
  { href: '/tasks', label: '任务', icon: CheckSquare },
  { href: '/calendar', label: '日历', icon: Calendar },
  { href: '/analytics', label: '复盘统计', icon: BarChart3 },
  { href: '/notifications', label: '通知', icon: Bell },
  { href: '/settings', label: '设置', icon: Settings },
  { href: '/logs', label: '操作日志', icon: ScrollText },
]

export default function Sidebar() {
  const pathname = usePathname()
  const [me, setMe] = useState<{ name: string } | null>(null)

  useEffect(() => {
    fetch('/api/v1/auth/me')
      .then(r => r.json())
      .then(j => setMe(j.data))
      .catch(() => {})
  }, [])

  return (
    <aside className="hidden md:flex flex-col w-[var(--sidebar-width)] h-screen bg-sidebar border-r border-sidebar-border fixed left-0 top-0">
      <div className="p-4 border-b border-sidebar-border">
        <h1 className="text-lg font-bold text-sidebar-foreground">Workbit</h1>
      </div>
      <nav className="flex-1 p-2 flex flex-col gap-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground'
              }`}
            >
              <Icon className="size-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-1 text-sm text-sidebar-foreground/80">
          <span className="size-7 rounded-full bg-sidebar-accent grid place-items-center text-xs">
            {me?.name?.[0] ?? '?'}
          </span>
          <span className="truncate flex-1">{me?.name ?? '加载中'}</span>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground"
          >
            登出
          </button>
        </div>
      </div>
    </aside>
  )
}
