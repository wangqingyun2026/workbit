'use client'
import { useState, useEffect } from 'react'

export default function MonthlyReportPage() {
  const [data, setData] = useState<{ monthStart: string; summary?: string; completedCount?: number; totalHours?: number; completionRate: number; totalThisMonth?: number; completedThisMonth?: number; createdThisMonth?: number } | null>(null)
  useEffect(() => { fetch('/api/v1/analytics/reports/monthly').then(r => r.json()).then(json => setData(json.data)) }, [])
  if (!data) return (
    <div className="flex items-center justify-center py-16">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
    </div>
  )
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#f1f5f9]">月报</h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          周期：{new Date(data.monthStart).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long' })} — {new Date().toLocaleDateString('zh-CN')}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
          <div className="text-2xl font-bold text-[#f1f5f9]">{data.totalThisMonth ?? 0}</div>
          <div className="text-xs text-[#64748b] mt-1">本月任务总数</div>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
          <div className="text-2xl font-bold text-green-400">{data.completedThisMonth ?? 0}</div>
          <div className="text-xs text-[#64748b] mt-1">本月已完成</div>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
          <div className="text-2xl font-bold text-indigo-400">{data.createdThisMonth ?? 0}</div>
          <div className="text-xs text-[#64748b] mt-1">本月新增</div>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
          <div className="text-2xl font-bold text-[#f1f5f9]">{data.completionRate ?? 0}%</div>
          <div className="text-xs text-[#64748b] mt-1">完成率</div>
        </div>
      </div>

      {/* Completion Rate Bar */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        <h2 className="text-sm font-semibold text-[#f1f5f9] mb-4">本月交付率</h2>
        <div className="w-full bg-[#252833] rounded-full h-3">
          <div
            className="h-3 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
            style={{ width: `${Math.min(data.completionRate ?? 0, 100)}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-xs text-[#64748b]">
          <span>已完成 {data.completedThisMonth ?? 0} / {data.totalThisMonth ?? 0}</span>
          <span>{data.completionRate ?? 0}%</span>
        </div>
      </div>

      {/* Summary */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        <h2 className="text-sm font-semibold text-[#f1f5f9] mb-3">月度摘要</h2>
        <p className="text-sm text-[#94a3b8] leading-relaxed">
          本月共创建 {data.createdThisMonth ?? 0} 个新任务，完成 {data.completedThisMonth ?? 0} 个任务，
          完成率 {data.completionRate ?? 0}%。{data.completionRate >= 80 ? '表现优秀，请继续保持。' : data.completionRate >= 50 ? '进度正常，可适当加快节奏。' : '完成率偏低，建议排查阻塞项。'}
        </p>
      </div>
    </div>
  )
}
