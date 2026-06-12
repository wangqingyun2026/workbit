'use client'
import { useState, useEffect } from 'react'

export default function WeeklyReportPage() {
  const [data, setData] = useState<any>(null)
  useEffect(() => { fetch('/api/v1/analytics/reports/weekly').then(r => r.json()).then(json => setData(json.data)) }, [])
  if (!data) return <div className="p-6">Loading...</div>
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">周报</h1>
      <p className="text-sm text-gray-500">周期：{new Date(data.weekStart).toLocaleDateString('zh-CN')} — {new Date().toLocaleDateString('zh-CN')}</p>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold text-lg mb-4">📝 本周总结</h2>
        <p className="text-gray-700">{data.summary}</p>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="font-semibold mb-3">✅ 本周完成 ({data.completedThisWeek?.length})</h2>
        <ul className="space-y-1 text-sm">{data.completedThisWeek?.map((t: any) => <li key={t.id} className="text-gray-700">• {t.title} <span className="text-gray-400">({t.project?.name})</span></li>)}</ul>
      </div>
    </div>
  )
}
