'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { LayoutDashboard, Building2, FolderKanban, ClipboardCheck, CheckSquare, Calendar, BarChart3, Bell, Settings, ScrollText } from 'lucide-react'
import { api } from '@/lib/api-client'

/* 导航 10 项——与原型 app.js NAV 同构（key/顺序/文案一致），badge 数据挂载后拉取 */
const NAV_ITEMS = [
  { href: '/dashboard', label: '工作台', icon: LayoutDashboard },
  { href: '/org', label: '组织架构', icon: Building2 },
  { href: '/projects', label: '项目', icon: FolderKanban },
  { href: '/approvals', label: '审批中心', icon: ClipboardCheck, badge: 'approvals' as const },
  { href: '/tasks', label: '任务', icon: CheckSquare },
  { href: '/calendar', label: '日历', icon: Calendar },
  { href: '/analytics', label: '复盘统计', icon: BarChart3 },
  { href: '/notifications', label: '通知', icon: Bell, badge: 'notifications' as const },
  { href: '/settings', label: '设置', icon: Settings },
  { href: '/logs', label: '操作日志', icon: ScrollText },
]

interface Me {
  name: string
  roles?: { name: string; code: string }[]
}

export default function Sidebar() {
  const pathname = usePathname()
  const [me, setMe] = useState<Me | null>(null)
  const [badges, setBadges] = useState<{ approvals: number; notifications: number }>({
    approvals: 0,
    notifications: 0,
  })

  useEffect(() => {
    api
      .get<Me>('/api/v1/auth/me', { silent: true })
      .then(({ data }) => setMe(data))
      .catch(() => {})
  }, [])

  /* 徽标：待审批总数 + 未读通知数（60s 轮询，与顶栏铃铛同源端点） */
  useEffect(() => {
    let alive = true
    async function pull() {
      try {
        const [rq, uc] = await Promise.all([
          api.get<{ total?: number; list?: unknown[] }>('/api/v1/dashboard/review-queue?pageSize=1', { silent: true }),
          api.get<{ count: number }>('/api/v1/notifications/unread-count', { silent: true }),
        ])
        if (!alive) return
        setBadges({
          approvals: rq.data?.total ?? rq.data?.list?.length ?? 0,
          notifications: uc.data?.count ?? 0,
        })
      } catch {
        /* 静默：徽标失败不打扰 */
      }
    }
    pull()
    const t = setInterval(pull, 60_000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [pathname])

  const roleName = me?.roles?.[0]?.name

  return (
    <aside className="hidden md:flex flex-col w-[var(--sidebar-width)] h-screen bg-sidebar border-r border-sidebar-border fixed left-0 top-0">
      {/* 品牌区（原型 renderShell：brand-mark + name + sub） */}
      <div className="p-4 border-b border-sidebar-border flex items-center gap-2.5">
        <div className="size-8 rounded-lg bg-primary text-primary-foreground grid place-items-center text-sm font-bold shrink-0">
          W
        </div>
        <div className="min-w-0">
          <h1 className="text-sm font-bold text-sidebar-foreground leading-tight">Workbit</h1>
          <p className="text-[11px] text-sidebar-foreground/50 leading-tight truncate">团队任务，井然有序</p>
        </div>
      </div>

      <nav className="flex-1 p-2 flex flex-col gap-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = pathname.startsWith(item.href)
          const badgeCount = item.badge ? badges[item.badge] : 0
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
              <span className="flex-1">{item.label}</span>
              {badgeCount > 0 && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] grid place-items-center leading-none">
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* 用户区（原型 nav-foot：头像 + 姓名/角色 + 登出） */}
      <div className="p-3 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-1 text-sm text-sidebar-foreground/80">
          <span className="size-7 rounded-full bg-sidebar-accent grid place-items-center text-xs shrink-0">
            {me?.name?.[0] ?? '?'}
          </span>
          <Link href="/profile" className="flex-1 min-w-0 hover:text-sidebar-foreground transition-colors">
            <span className="block truncate font-medium leading-tight">{me?.name ?? '加载中'}</span>
            {roleName && (
              <span className="block truncate text-[11px] text-sidebar-foreground/50 leading-tight">{roleName}</span>
            )}
          </Link>
          <button
            onClick={() => signOut({ callbackUrl: '/login' })}
            className="text-xs text-sidebar-foreground/60 hover:text-sidebar-foreground shrink-0"
          >
            登出
          </button>
        </div>
      </div>
    </aside>
  )
}
