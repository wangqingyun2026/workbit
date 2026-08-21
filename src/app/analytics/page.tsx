'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingUp, Users, FolderOpen, FileText, Download } from 'lucide-react'

type Tab = 'personal' | 'team' | 'projects' | 'reports'

export default function AnalyticsPage() {
  const [tab, setTab] = useState<Tab>('personal')
  const [data, setData] = useState<{ totalTasks?: number; completedTasks?: number; overdueTasks?: number; completionRate?: number; tasksByStatus?: { status: string; count: number }[]; weeklyCompleted?: number; weeklyHours?: number; avgCompletionDays?: number; overdueRate?: number } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(true)
    const urls: Record<Tab, string> = {
      personal: '/api/v1/analytics/personal',
      team: '/api/v1/analytics/team',
      projects: '/api/v1/analytics/projects',
      reports: '/api/v1/analytics/reports/weekly',
    }
    fetch(urls[tab]).then(r => r.json()).then(json => {
      setData(json.data); setLoading(false)
    }).catch(() => setLoading(false))
  }, [tab])

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'personal', label: '个人效率', icon: <TrendingUp size={16} /> },
    { key: 'team', label: '团队统计', icon: <Users size={16} /> },
    { key: 'projects', label: '项目分析', icon: <FolderOpen size={16} /> },
    { key: 'reports', label: '报表', icon: <FileText size={16} /> },
  ]

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">复盘统计</h1>
          <p className="text-sm text-[#64748b] mt-0.5">个人/项目/团队三维数据统计与分析</p>
        </div>
        <Link href="/analytics/export"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
          <Download size={16} />数据导出
        </Link>
      </div>

      <div className="flex gap-1 border-b border-[#252833]">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
            }`}>{t.icon}{t.label}</button>
        ))}
      </div>

      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
          </div>
        ) : !data ? (
          <p className="text-sm text-[#475569] text-center py-12">暂无数据</p>
        ) : tab === 'personal' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: '总任务', value: data.totalTasks, color: 'text-[#f1f5f9]' },
                { label: '已完成', value: data.completedTasks, color: 'text-green-400' },
                { label: '已逾期', value: data.overdueTasks, color: 'text-red-400' },
                { label: '完成率', value: `${data.completionRate}%`, color: 'text-indigo-400' },
              ].map((m, i) => (
                <div key={i} className="rounded-lg bg-[#252833] p-4 text-center">
                  <div className={`text-2xl font-bold ${m.color}`}>{m.value}</div>
                  <div className="text-xs text-[#64748b] mt-1">{m.label}</div>
                </div>
              ))}
            </div>
            {data.tasksByStatus && (
              <div>
                <h3 className="text-sm font-semibold text-[#f1f5f9] mb-3">状态分布</h3>
                <div className="flex flex-wrap gap-3">
                  {data.tasksByStatus.map((s: { status: string; count: number }) => (
                    <div key={s.status} className="px-3 py-1.5 rounded-lg bg-[#252833] text-sm">
                      <span className="text-[#94a3b8]">{s.status}</span>
                      <span className="ml-2 font-semibold text-[#f1f5f9]">{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : tab === 'team' ? (
          <div className="space-y-3">
            {Array.isArray(data) ? data.map((s: { user?: { name: string }; userId: string; taskCount: number }, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-[#252833]">
                <span className="text-sm text-[#e2e8f0]">{s.user?.name || s.userId}</span>
                <span className="text-sm font-semibold text-[#f1f5f9]">{s.taskCount} 任务</span>
              </div>
            )) : <p className="text-sm text-[#475569]">需要部门负责人及以上权限查看团队数据</p>}
          </div>
        ) : tab === 'projects' ? (
          <div className="space-y-3">
            {Array.isArray(data) ? data.map((p: { id: string; name: string; totalTasks: number; completionRate: number }) => (
              <Link key={p.id} href={`/projects/${p.id}/stats`}
                className="flex items-center justify-between p-3 rounded-lg bg-[#252833] hover:bg-[#2a2d3a] transition-colors">
                <div>
                  <div className="text-sm font-medium text-[#e2e8f0]">{p.name}</div>
                  <div className="text-xs text-[#64748b] mt-0.5">{p.totalTasks} 任务 · 完成率 {p.completionRate}%</div>
                </div>
                <div className="text-xs text-indigo-400">查看详情 →</div>
              </Link>
            )) : <p className="text-sm text-[#475569]">暂无项目数据</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: '本周完成任务', value: data?.weeklyCompleted ?? '-' },
                { label: '本周登记工时', value: data?.weeklyHours ? `${data.weeklyHours}h` : '-' },
                { label: '平均完成天数', value: data?.avgCompletionDays ?? '-' },
                { label: '逾期率', value: data?.overdueRate ? `${data.overdueRate}%` : '-' },
              ].map((m, i) => (
                <div key={i} className="rounded-lg bg-[#252833] p-4 text-center">
                  <div className="text-2xl font-bold text-[#f1f5f9]">{m.value}</div>
                  <div className="text-xs text-[#64748b] mt-1">{m.label}</div>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Link href="/analytics/reports/weekly" className="text-xs text-indigo-400 hover:text-indigo-300">周报详情 →</Link>
              <Link href="/analytics/reports/monthly" className="text-xs text-indigo-400 hover:text-indigo-300">月报详情 →</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
