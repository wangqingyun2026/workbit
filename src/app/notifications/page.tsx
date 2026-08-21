'use client'
import { useState, useEffect } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { NotificationType } from '@prisma/client'
import { useToast } from '@/hooks/use-toast'

const TYPE_LABELS: Record<string, string> = {
  assign: '任务分配', review_request: '审核请求', review_result: '审核结果',
  collaborator_added: '添加协作', deadline_reminder: '到期提醒', task_cancelled: '任务取消',
  project_approval_request: '项目审批', project_approval_result: '审批结果',
  project_created: '项目创建', project_member_added: '加入项目',
}

const TYPE_FILTERS = [
  { key: '', label: '全部' },
  { key: 'assign', label: '任务分配' },
  { key: 'review_request', label: '审核请求' },
  { key: 'review_result', label: '审核结果' },
  { key: 'project_approval_request', label: '项目审批' },
]

export default function NotificationsPage() {
  const { toast } = useToast()
  const [notifications, setNotifications] = useState<{ id: string; type: NotificationType; title: string; content: string; isRead: boolean; createdAt: string }[]>([])
  const [filter, setFilter] = useState('')
  const [unreadCount, setUnreadCount] = useState(0)

  const load = () => {
    const url = filter
      ? `/api/v1/notifications?pageSize=50&type=${filter}`
      : '/api/v1/notifications?pageSize=50'
    fetch(url).then(r => r.json()).then(json => {
      const list = json.data?.list || []
      setNotifications(list)
      setUnreadCount(list.filter((n: { isRead: boolean }) => !n.isRead).length)
    })
  }
  useEffect(load, [filter])

  async function markRead(id: string) {
    await fetch(`/api/v1/notifications/${id}/read`, { method: 'POST' })
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n))
    setUnreadCount(c => Math.max(0, c - 1))
  }

  async function markAllRead() {
    await fetch('/api/v1/notifications/read-all', { method: 'POST' })
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })))
    setUnreadCount(0)
    toast('success', '已全部标记为已读')
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">通知</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            {unreadCount > 0 ? `${unreadCount} 条未读` : '全部已读'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllRead}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
            <CheckCheck size={16} />全部已读
          </button>
        )}
      </div>

      {/* Type Filters */}
      <div className="flex gap-1 flex-wrap">
        {TYPE_FILTERS.map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filter === t.key ? 'bg-indigo-500/20 text-indigo-400' : 'text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#252833]'
            }`}>{t.label}</button>
        ))}
      </div>

      {/* Notification List */}
      <div className="space-y-2">
        {notifications.length === 0 ? (
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-12 text-center">
            <Bell size={32} className="mx-auto text-[#333847] mb-3" />
            <p className="text-sm text-[#475569]">暂无通知</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id}
              onClick={() => !n.isRead && markRead(n.id)}
              className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                n.isRead ? 'bg-[#1a1d26] border-[#252833]' : 'bg-indigo-500/5 border-indigo-500/20'
              } hover:border-[#333847]`}>
              {!n.isRead && <span className="size-2 rounded-full bg-indigo-400 mt-1.5 flex-shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs px-1.5 py-px rounded bg-[#252833] text-[#94a3b8]">
                    {TYPE_LABELS[n.type] || n.type}
                  </span>
                  <span className="text-xs text-[#475569]">
                    {new Date(n.createdAt).toLocaleString('zh-CN')}
                  </span>
                </div>
                <h4 className="text-sm font-medium text-[#e2e8f0]">{n.title}</h4>
                {n.content && <p className="text-xs text-[#64748b] mt-0.5 truncate">{n.content}</p>}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
