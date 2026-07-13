'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { StateBadge } from '@/components/task/StateBadge'
import { Badge } from '@/components/ui/badge'

type Tab = 'tasks' | 'watched'

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<Tab>('tasks')
  const [myTasks, setMyTasks] = useState<any[]>([])
  const [watchedTasks, setWatchedTasks] = useState<any[]>([])
  const [loadingTasks, setLoadingTasks] = useState(false)

  useEffect(() => {
    fetch('/api/v1/dashboard/overview').then(r => r.json()).then(json => setData(json.data))
  }, [])

  useEffect(() => {
    if (activeTab === 'tasks') loadMyTasks()
    else loadWatchedTasks()
  }, [activeTab])

  async function loadMyTasks() {
    setLoadingTasks(true)
    const res = await fetch('/api/v1/dashboard/my-tasks')
    const json = await res.json()
    setMyTasks(json.data?.list || [])
    setLoadingTasks(false)
  }

  async function loadWatchedTasks() {
    setLoadingTasks(true)
    const res = await fetch('/api/v1/dashboard/watched-tasks?pageSize=50')
    const json = await res.json()
    setWatchedTasks(json.data?.list || [])
    setLoadingTasks(false)
  }

  if (!data) return <div className="p-6 text-muted-foreground">Loading...</div>

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-foreground">工作台</h1>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link href="/tasks?status=pending" className="bg-primary rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">📋</div>
          <div className="text-3xl font-bold">{data.myTasks}</div>
          <div className="text-sm opacity-90">待处理任务</div>
        </Link>
        <Link href="/approvals" className="bg-primary rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">✅</div>
          <div className="text-3xl font-bold">{data.reviewTasks}</div>
          <div className="text-sm opacity-90">待审核</div>
        </Link>
        <Link href="/tasks?status=in_progress" className="bg-primary rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">⚠️</div>
          <div className="text-3xl font-bold">{data.overdueTasks}</div>
          <div className="text-sm opacity-90">已逾期</div>
        </Link>
        <Link href="/projects" className="bg-primary rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">📁</div>
          <div className="text-3xl font-bold">{data.activeProjects}</div>
          <div className="text-sm opacity-90">活跃项目</div>
        </Link>
      </div>

      {/* 我发起的审批 */}
      <div className="bg-card rounded-lg border border-border p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">我发起的审批</h2>
          <Link href="/approvals?tab=initiated" className="text-sm text-primary hover:underline">查看全部</Link>
        </div>
        {(!data.myInitiatedProjects || data.myInitiatedProjects.length === 0) ? (
          <p className="text-sm text-muted-foreground">暂无进行中的审批</p>
        ) : (
          data.myInitiatedProjects.map((p: any) => (
            <div key={p.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0 text-sm">
              <Link href={`/projects/${p.id}`} className="font-medium truncate hover:text-primary">{p.name}</Link>
              <div className="ml-auto flex items-center gap-1">
                {p.approvals?.map((a: any) => {
                  const variant = a.action === 'approve' ? 'secondary' : a.action === 'reject' ? 'destructive' : a.level === p.currentApprovalLevel ? 'default' : 'outline'
                  return (
                    <Badge key={a.id} variant={variant as any}>
                      L{a.level} {a.approver?.name ?? '未指定'}
                    </Badge>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 任务列表区 — 我的任务 / 我关注的 Tab */}
      <div className="bg-card rounded-lg border border-border p-5">
        <div className="flex items-center gap-4 mb-4 border-b border-border pb-2">
          <button
            onClick={() => setActiveTab('tasks')}
            className={`text-sm font-medium pb-2 -mb-[2px] border-b-2 transition-colors ${
              activeTab === 'tasks'
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            我的任务
          </button>
          <button
            onClick={() => setActiveTab('watched')}
            className={`text-sm font-medium pb-2 -mb-[2px] border-b-2 transition-colors ${
              activeTab === 'watched'
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            我关注的
          </button>
        </div>

        {loadingTasks ? (
          <p className="text-sm text-muted-foreground py-4">加载中...</p>
        ) : activeTab === 'tasks' ? (
          myTasks.length > 0 ? (
            <div className="space-y-1">
              {myTasks.map((task: any) => (
                <div key={task.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0 text-sm">
                  <StateBadge status={task.status} />
                  <Link href={`/tasks/${task.id}`} className="text-foreground hover:text-primary truncate flex-1">{task.title}</Link>
                  <span className="text-muted-foreground text-xs">{task.project?.name}</span>
                  {task.dueDate && new Date(task.dueDate) < new Date() && (
                    <span className="text-red-500 text-xs">逾期</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4">暂无任务，去项目里创建吧</p>
          )
        ) : (
          watchedTasks.length > 0 ? (
            <div className="space-y-1">
              {watchedTasks.map((task: any) => (
                <div key={task.id} className="flex items-center gap-3 py-2 border-b border-border last:border-0 text-sm">
                  <StateBadge status={task.status} />
                  <Link href={`/tasks/${task.id}`} className="text-foreground hover:text-primary truncate flex-1">{task.title}</Link>
                  <span className="text-muted-foreground text-xs">{task.project?.name}</span>
                  <span className="text-muted-foreground text-xs">{task.assignee?.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground py-4">暂无关注的任务</p>
          )
        )}
      </div>
    </div>
  )
}
