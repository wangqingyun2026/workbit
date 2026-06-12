'use client'
import { useState, useEffect } from 'react'

export default function PersonalAnalyticsPage() {
  const [data, setData] = useState<any>(null)
  useEffect(() => { fetch('/api/v1/analytics/personal').then(r => r.json()).then(json => setData(json.data)) }, [])
  if (!data) return <div className="p-6">Loading...</div>
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">个人效率分析</h1>
        <a href="/api/v1/analytics/export?format=csv" className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">导出 CSV</a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center"><div className="text-3xl font-bold text-blue-600">{data.totalTasks}</div><div className="text-sm text-gray-500">总任务</div></div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center"><div className="text-3xl font-bold text-green-600">{data.completedTasks}</div><div className="text-sm text-gray-500">已完成</div></div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center"><div className="text-3xl font-bold text-red-600">{data.overdueTasks}</div><div className="text-sm text-gray-500">已逾期</div></div>
        <div className="bg-white rounded-lg border border-gray-200 p-5 text-center"><div className="text-3xl font-bold text-purple-600">{data.completionRate}%</div><div className="text-sm text-gray-500">完成率</div></div>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <h2 className="font-semibold mb-3">任务状态分布</h2>
        <div className="flex gap-4">{data.tasksByStatus?.map((s: any) => <div key={s.status} className="flex items-center gap-2"><span className="text-sm text-gray-500">{s.status}</span><span className="font-medium">{s.count}</span></div>)}</div>
      </div>
    </div>
  )
}
