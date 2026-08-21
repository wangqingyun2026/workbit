'use client'
import { useState, useEffect } from 'react'

export default function WeeklyReportPage() {
  const [data, setData] = useState<{ weekStart: string; summary: string; completedThisWeek?: { id: string; title: string; project?: { name: string } }[] } | null>(null)
  useEffect(() => { fetch('/api/v1/analytics/reports/weekly').then(r => r.json()).then(json => setData(json.data)) }, [])
  if (!data) return <div className="p-6">Loading...</div>
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">周报</h1>
      <p className="text-sm text-muted-foreground">周期：{new Date(data.weekStart).toLocaleDateString('zh-CN')} — {new Date().toLocaleDateString('zh-CN')}</p>
      <div className="bg-white rounded-lg border border-border p-6">
        <h2 className="font-semibold text-lg mb-4">📝 本周总结</h2>
        <p className="text-foreground">{data.summary}</p>
      </div>
      <div className="bg-white rounded-lg border border-border p-6">
        <h2 className="font-semibold mb-3">✅ 本周完成 ({data.completedThisWeek?.length})</h2>
        <ul className="space-y-1 text-sm">{data.completedThisWeek?.map((t) => <li key={t.id} className="text-foreground">• {t.title} <span className="text-muted-foreground">({t.project?.name})</span></li>)}</ul>
      </div>
    </div>
  )
}
