'use client'

import { useState, useEffect } from 'react'
import type { Notification } from '@prisma/client'

const TYPE_LABELS: Record<string, string> = {
  assign: '任务分配',
  review_request: '审核请求',
  review_result: '审核结果',
  collaborator_added: '添加协作',
  deadline_reminder: '到期提醒',
  task_cancelled: '任务取消',
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])

  useEffect(() => {
    fetch('/api/v1/notifications?pageSize=50')
      .then((r) => r.json())
      .then((json) => setNotifications(json.data?.list || []))
  }, [])

  async function markRead(id: string) {
    await fetch(`/api/v1/notifications/${id}/read`, { method: 'POST' })
    setNotifications((prev) =>
      prev.map((n: any) => (n.id === id ? { ...n, isRead: true } : n))
    )
  }

  async function markAllRead() {
    await fetch('/api/v1/notifications/read-all', { method: 'POST' })
    setNotifications((prev) => prev.map((n: any) => ({ ...n, isRead: true })))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">通知</h1>
        <button onClick={markAllRead} className="text-sm hover:text-primary hover:underline">
          全部已读
        </button>
      </div>
      <div className="space-y-2">
        {notifications.length === 0 && (
          <p className="text-center text-muted-foreground py-12">暂无通知</p>
        )}
        {notifications.map((n: any) => (
          <div
            key={n.id}
            className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer ${
              n.isRead ? 'bg-card border-border' : 'bg-blue-50 border-blue-200'
            }`}
            onClick={() => !n.isRead && markRead(n.id)}
          >
            <span className="text-xs px-1.5 py-0.5 rounded text-muted-foreground/10 text-muted-foreground shrink-0">
              {TYPE_LABELS[n.type] || n.type}
            </span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-medium text-foreground">{n.title}</h4>
              <p className="text-sm text-muted-foreground truncate">{n.content}</p>
            </div>
            <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
              {new Date(n.createdAt).toLocaleString('zh-CN')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
