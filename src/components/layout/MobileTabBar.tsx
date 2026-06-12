'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { href: '/dashboard', label: '工作台', icon: '📊' },
  { href: '/projects', label: '项目', icon: '📁' },
  { href: '/tasks', label: '任务', icon: '✅' },
  { href: '/calendar', label: '日历', icon: '📅' },
  { href: '/profile', label: '我的', icon: '👤' },
]

export default function MobileTabBar() {
  const pathname = usePathname()
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="flex">
        {TABS.map(tab => (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex-1 flex flex-col items-center py-2 text-xs transition-colors ${
              pathname.startsWith(tab.href) ? 'text-blue-600' : 'text-gray-500'
            }`}
          >
            <span className="text-lg">{tab.icon}</span>
            {tab.label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
