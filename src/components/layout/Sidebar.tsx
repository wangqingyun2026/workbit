'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { href: '/dashboard', label: '工作台', icon: '📊' },
  { href: '/org', label: '组织架构', icon: '🏢' },
  { href: '/projects', label: '项目', icon: '📁' },
  { href: '/tasks', label: '任务', icon: '✅' },
  { href: '/calendar', label: '日历', icon: '📅' },
  { href: '/analytics', label: '复盘统计', icon: '📝' },
  { href: '/notifications', label: '通知', icon: '📢' },
  { href: '/settings', label: '设置', icon: '⚙️' },
  { href: '/logs', label: '操作日志', icon: '📋' },
]

export default function Sidebar() {
  const pathname = usePathname()
  return (
    <aside className="hidden md:flex flex-col w-[var(--sidebar-width)] h-screen bg-white border-r border-gray-200 fixed left-0 top-0">
      <div className="p-4 border-b border-gray-100">
        <h1 className="text-lg font-bold">PM System</h1>
      </div>
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
              pathname.startsWith(item.href) ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <span>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  )
}
