'use client'
import { useState, useEffect } from 'react'

export default function PersonalAnalyticsPage() {
  const [data, setData] = useState<any>(null)
  useEffect(() => { fetch('/api/v1/analytics/personal').then(r => r.json()).then(json => setData(json.data)) }, [])
  if (!data) return <div className="p-6">Loading...</div>
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">个人效率分析</h1>
        <a href="/api/v1/analytics/export?format=csv" className="px-4 py-2 bg-primary text-white text-sm rounded-md hover:bg-primary/80">导出 CSV</a>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-lg border border-border p-5 text-center"><div className="text-3xl font-bold hover:text-primary">{data.totalTasks}</div><div className="text-sm text-muted-foreground">总任务</div></div>
        <div className="bg-card rounded-lg border border-border p-5 text-center"><div className="text-3xl font-bold text-green-600">{data.completedTasks}</div><div className="text-sm text-muted-foreground">已完成</div></div>
        <div className="bg-card rounded-lg border border-border p-5 text-center"><div className="text-3xl font-bold text-red-600">{data.overdueTasks}</div><div className="text-sm text-muted-foreground">已逾期</div></div>
        <div className="bg-card rounded-lg border border-border p-5 text-center"><div className="text-3xl font-bold text-purple-600">{data.completionRate}%</div><div className="text-sm text-muted-foreground">完成率</div></div>
      </div>
      <div className="bg-card rounded-lg border border-border p-5">
        <h2 className="font-semibold mb-3">任务状态分布</h2>
        <div className="flex gap-4">{data.tasksByStatus?.map((s: any) => <div key={s.status} className="flex items-center gap-2"><span className="text-sm text-muted-foreground">{s.status}</span><span className="font-medium">{s.count}</span></div>)}</div>
      </div>
    </div>
  )
}
