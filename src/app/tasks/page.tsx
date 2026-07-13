'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { StateBadge, PriorityBadge } from '@/components/task/StateBadge'

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [filters, setFilters] = useState({ status: '', priority: '' })

  useEffect(() => {
    const params = new URLSearchParams()
    if (filters.status) params.set('status', filters.status)
    if (filters.priority) params.set('priority', filters.priority)
    params.set('pageSize', '50')
    fetch(`/api/v1/tasks?${params}`)
      .then(r => r.json()).then(json => setTasks(json.data?.list || []))
  }, [filters])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">任务</h1>
        <Link href="/tasks/new" className="px-3 py-1.5 bg-primary text-white text-sm rounded-md hover:opacity-90">+ 新建任务</Link>
      </div>
      <div className="flex gap-2 mb-4">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))} className="px-3 py-1.5 border border-input rounded-md text-sm">
          <option value="">全部状态</option>
          <option value="pending_approval">待立项</option>
          <option value="unplanned">未排期</option><option value="pending">待处理</option>
          <option value="in_progress">进行中</option><option value="paused">已暂停</option>
          <option value="in_review">待审核</option>
          <option value="completed">已完成</option><option value="rejected">已驳回</option>
          <option value="cancelled">已取消</option>
        </select>
        <select value={filters.priority} onChange={e => setFilters(f => ({ ...f, priority: e.target.value }))} className="px-3 py-1.5 border border-input rounded-md text-sm">
          <option value="">全部优先级</option>
          <option value="urgent">紧急</option><option value="high">高</option>
          <option value="medium">中</option><option value="low">低</option>
        </select>
      </div>
      <div className="bg-card rounded-lg border border-border">
        {tasks.map((task: any) => (
          <div key={task.id} className="flex items-center gap-4 px-4 py-3 border-b border-border hover:bg-secondary/40">
            <StateBadge status={task.status} />
            <Link href={`/tasks/${task.id}`} className="flex-1 text-sm font-medium text-foreground hover:hover:text-primary">{task.title}</Link>
            <PriorityBadge priority={task.priority} />
            <span className="text-xs text-muted-foreground">{task.assignee?.name || '未分配'}</span>
            <span className="text-xs text-muted-foreground">{task.project?.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
