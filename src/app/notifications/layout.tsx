import Sidebar from '@/components/layout/Sidebar'
import MobileTabBar from '@/components/layout/MobileTabBar'

export default function NotificationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Sidebar />
      <div className="md:ml-[var(--sidebar-width)] pb-16 md:pb-0">{children}</div>
      <MobileTabBar />
    </div>
  )
}
