'use client'

import { usePathname } from 'next/navigation'
import Sidebar from '@/components/layout/Sidebar'
import Topbar from '@/components/layout/Topbar'

/**
 * ShellWrapper —— 根据路由决定是否渲染 Sidebar/Topbar。
 * 登录页、NextAuth 内置页不渲染壳，其余页面正常渲染。
 */
export default function ShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  // 无需壳的页面
  const noShell =
    pathname === '/login' ||
    pathname.startsWith('/api/auth')

  if (noShell) {
    return <>{children}</>
  }

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="md:ml-[var(--sidebar-width)] min-h-screen flex flex-col">
        <Topbar />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  )
}
