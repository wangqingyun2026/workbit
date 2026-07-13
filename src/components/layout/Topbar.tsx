'use client'

/**
 * Topbar —— 全局顶栏（ui-1to1 计划 C3，对齐原型 app.js renderShell 顶栏区）。
 *
 * 三件套：
 * - 面包屑：按路由段生成、逐级可点（app.js buildCrumb 等价）
 * - 全局搜索：`/` 快捷键聚焦，输入防抖调 GET /api/v1/search，下拉分组结果
 * - 通知铃：GET /api/v1/notifications/unread-count 60s 轮询 + 未读红点
 */

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Bell, Search, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api-client'
import { cn } from '@/lib/utils'

/* ---------- 面包屑：路由段 → 中文标签（对齐 Sidebar NAV 与原型 crumb 文案） ---------- */

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: '工作台',
  org: '组织架构',
  departments: '部门',
  users: '用户',
  invite: '邀请用户',
  roles: '角色权限',
  projects: '项目',
  archived: '归档',
  board: '看板',
  stats: '统计',
  settings: '设置',
  approvals: '审批中心',
  tasks: '任务',
  new: '新建',
  calendar: '日历',
  analytics: '复盘统计',
  reports: '报表',
  weekly: '周报',
  monthly: '月报',
  notifications: '通知',
  logs: '操作日志',
  profile: '个人资料',
  files: '文件管理',
  'product-lines': '产品线',
}

function buildCrumbs(pathname: string): { label: string; href: string }[] {
  const segments = pathname.split('/').filter(Boolean)
  const crumbs: { label: string; href: string }[] = []
  let href = ''
  for (const seg of segments) {
    href += `/${seg}`
    // 动态段（uuid 等）显示为「详情」，不猜实体名（详情页页头自会显示名称）
    const label = SEGMENT_LABELS[seg] ?? (seg.length > 20 ? '详情' : seg)
    crumbs.push({ label, href })
  }
  return crumbs
}

/* ---------- 搜索结果类型（对齐 GET /api/v1/search 响应） ---------- */

interface SearchResults {
  tasks?: { id: string; title: string; status: string; project?: { id: string; name: string } | null }[]
  projects?: { id: string; name: string; status: string }[]
  users?: { id: string; name: string; email: string; department?: { name: string } | null }[]
}

export default function Topbar() {
  const pathname = usePathname()
  const router = useRouter()
  const [unread, setUnread] = useState(0)
  const [q, setQ] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  const crumbs = buildCrumbs(pathname)

  /* 未读数轮询（60s） */
  useEffect(() => {
    let alive = true
    async function pull() {
      try {
        const { data } = await api.get<{ count: number }>('/api/v1/notifications/unread-count', {
          silent: true,
        })
        if (alive) setUnread(data?.count ?? 0)
      } catch {
        /* 静默 */
      }
    }
    pull()
    const t = setInterval(pull, 60_000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [pathname])

  /* `/` 快捷键聚焦搜索（app.js 顶栏 kbd 提示） */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && !target.isContentEditable) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  /* 搜索防抖 */
  useEffect(() => {
    if (!q.trim()) {
      setResults(null)
      return
    }
    const t = setTimeout(async () => {
      try {
        const { data } = await api.get<SearchResults>(
          `/api/v1/search?q=${encodeURIComponent(q.trim())}`,
          { silent: true },
        )
        setResults(data ?? null)
        setSearchOpen(true)
      } catch {
        setResults(null)
      }
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  /* 点击外部关闭结果下拉 */
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setSearchOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [])

  function go(href: string) {
    setSearchOpen(false)
    setQ('')
    router.push(href)
  }

  const empty =
    results && !(results.tasks?.length || results.projects?.length || results.users?.length)

  return (
    <header className="sticky top-0 z-40 flex items-center gap-4 h-14 px-6 bg-background/80 backdrop-blur border-b border-border">
      {/* 面包屑 */}
      <nav aria-label="面包屑" className="flex items-center gap-1 min-w-0">
        {crumbs.map((c, i) => (
          <span key={c.href} className="flex items-center gap-1 min-w-0">
            {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground shrink-0" />}
            {i === crumbs.length - 1 ? (
              <span className="text-sm font-medium truncate">{c.label}</span>
            ) : (
              <Link
                href={c.href}
                className="text-sm text-muted-foreground hover:text-foreground truncate transition-colors"
              >
                {c.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <div className="flex-1" />

      {/* 通知铃 */}
      <Link
        href="/notifications"
        aria-label={`通知${unread > 0 ? `（${unread} 条未读）` : ''}`}
        className="relative p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
      >
        <Bell className="size-4" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 size-2 rounded-full bg-destructive" aria-hidden="true" />
        )}
      </Link>

      {/* 全局搜索 */}
      <div ref={boxRef} className="relative w-64">
        <div className="flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5">
          <Search className="size-3.5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => results && setSearchOpen(true)}
            placeholder="搜索项目、任务、人员"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground min-w-0"
          />
          <kbd className="text-[10px] text-muted-foreground border border-border rounded px-1 shrink-0">/</kbd>
        </div>

        {searchOpen && results && (
          <div className="absolute right-0 top-full mt-2 w-80 max-h-96 overflow-y-auto rounded-lg border border-border bg-popover text-popover-foreground shadow-xl p-2">
            {empty && <p className="text-sm text-muted-foreground py-4 text-center">无结果</p>}
            {!!results.projects?.length && (
              <SearchGroup label="项目">
                {results.projects.map((p) => (
                  <SearchRow key={p.id} onClick={() => go(`/projects/${p.id}`)} title={p.name} meta={p.status} />
                ))}
              </SearchGroup>
            )}
            {!!results.tasks?.length && (
              <SearchGroup label="任务">
                {results.tasks.map((t) => (
                  <SearchRow
                    key={t.id}
                    onClick={() => go(`/tasks/${t.id}`)}
                    title={t.title}
                    meta={t.project?.name ?? t.status}
                  />
                ))}
              </SearchGroup>
            )}
            {!!results.users?.length && (
              <SearchGroup label="人员">
                {results.users.map((u) => (
                  <SearchRow
                    key={u.id}
                    onClick={() => go(`/org/users/${u.id}`)}
                    title={u.name}
                    meta={u.department?.name ?? u.email}
                  />
                ))}
              </SearchGroup>
            )}
          </div>
        )}
      </div>
    </header>
  )
}

function SearchGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-1 last:mb-0">
      <p className="px-2 py-1 text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

function SearchRow({ title, meta, onClick }: { title: string; meta?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('w-full flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left hover:bg-muted transition-colors')}
    >
      <span className="text-sm truncate">{title}</span>
      {meta && <span className="text-xs text-muted-foreground shrink-0">{meta}</span>}
    </button>
  )
}
