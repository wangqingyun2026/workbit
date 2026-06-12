'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { StateBadge } from '@/components/task/StateBadge'

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    fetch('/api/v1/dashboard/overview').then(r => r.json()).then(json => setData(json.data))
  }, [])

  if (!data) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">工作台</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link href="/tasks?status=pending" className="bg-blue-500 rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">📋</div>
          <div className="text-3xl font-bold">{data.myTasks}</div>
          <div className="text-sm opacity-90">待处理任务</div>
        </Link>
        <Link href="/dashboard/review-queue" className="bg-purple-500 rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">✅</div>
          <div className="text-3xl font-bold">{data.reviewTasks}</div>
          <div className="text-sm opacity-90">待审核</div>
        </Link>
        <Link href="/tasks?status=in_progress" className="bg-red-500 rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">⚠️</div>
          <div className="text-3xl font-bold">{data.overdueTasks}</div>
          <div className="text-sm opacity-90">已逾期</div>
        </Link>
        <Link href="/projects" className="bg-green-500 rounded-lg p-5 text-white">
          <div className="text-2xl mb-1">📁</div>
          <div className="text-3xl font-bold">{data.activeProjects}</div>
          <div className="text-sm opacity-90">活跃项目</div>
        </Link>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">最近的任务</h2>
        {data.recentTasks?.map((task: any) => (
          <div key={task.id} className="flex items-center gap-3 py-2 border-b border-gray-50 text-sm">
            <StateBadge status={task.status} />
            <Link href={`/tasks/${task.id}`} className="text-gray-800 hover:text-blue-600">{task.title}</Link>
            <span className="text-gray-400 ml-auto">{task.project?.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
