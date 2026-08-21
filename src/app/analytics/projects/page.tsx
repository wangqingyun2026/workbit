'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  BarChart3,
  TrendingUp,
  CheckCircle2,
  FolderOpen,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'

export default function ProjectsAnalyticsPage() {
  const [data, setData] = useState<{ id: string; name: string; totalTasks: number; completionRate: number; completedTasks: number; status: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [sortKey, setSortKey] = useState<'completionRate' | 'totalTasks'>('completionRate')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  useEffect(() => {
    fetch('/api/v1/analytics/projects')
      .then((r) => r.json())
      .then((json) => {
        setData(json.data || [])
        setLoading(false)
      })
  }, [])

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => {
      const val = sortDir === 'desc' ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey]
      return val
    })
  }, [data, sortKey, sortDir])

  const totals = useMemo(() => {
    const totalTasks = data.reduce((s, p) => s + p.totalTasks, 0)
    const totalCompleted = data.reduce((s, p) => s + p.completedTasks, 0)
    const avgRate =
      data.length > 0
        ? Math.round((totalCompleted / (totalTasks || 1)) * 10000) / 100
        : 0
    const activeProjects = data.filter((p) => p.status === 'active').length
    return { totalTasks, totalCompleted, avgRate, activeProjects }
  }, [data])

  const maxTasks = Math.max(...data.map((p) => p.totalTasks), 1)

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">项目分析</h1>
          <p className="text-sm text-[#64748b] mt-0.5">各项目任务完成情况概览</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <FolderOpen size={16} className="text-indigo-400" />
            <span className="text-xs text-[#64748b]">活跃项目</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{totals.activeProjects}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={16} className="text-blue-400" />
            <span className="text-xs text-[#64748b]">总任务</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{totals.totalTasks}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 size={16} className="text-green-400" />
            <span className="text-xs text-[#64748b]">已完成</span>
          </div>
          <p className="text-2xl font-bold text-green-400">{totals.totalCompleted}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-purple-400" />
            <span className="text-xs text-[#64748b]">平均完成率</span>
          </div>
          <p className="text-2xl font-bold text-purple-400">{totals.avgRate}%</p>
        </div>
      </div>

      {/* Sorting Controls */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-[#64748b]">排序：</span>
        {([
          { key: 'completionRate', label: '完成率' },
          { key: 'totalTasks', label: '任务数' },
        ] as const).map((opt) => (
          <button
            key={opt.key}
            onClick={() => {
              if (sortKey === opt.key) {
                setSortDir(sortDir === 'desc' ? 'asc' : 'desc')
              } else {
                setSortKey(opt.key)
                setSortDir('desc')
              }
            }}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
              sortKey === opt.key
                ? 'bg-indigo-500/20 text-indigo-400'
                : 'text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#252833]'
            }`}
          >
            {opt.label} {sortKey === opt.key && (sortDir === 'desc' ? '↓' : '↑')}
          </button>
        ))}
      </div>

      {/* Projects Table */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#252833]">
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">项目</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">状态</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">总任务</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">已完成</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">完成率</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">进度</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((project, idx) => {
                const barWidth = (project.totalTasks / maxTasks) * 100
                return (
                  <tr
                    key={project.id}
                    className="border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3 text-xs text-[#475569]">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/projects/${project.id}`}
                        className="text-sm text-[#e2e8f0] hover:text-indigo-400 transition-colors font-medium"
                      >
                        {project.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          project.status === 'active'
                            ? 'bg-primary/100/10 text-green-400'
                            : project.status === 'archived'
                            ? 'bg-[#252833] text-[#475569]'
                            : 'bg-blue-500/10 text-blue-400'
                        }`}
                      >
                        {project.status === 'active' ? '进行中' : project.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-sm text-[#e2e8f0]">
                      {project.totalTasks}
                    </td>
                    <td className="px-4 py-3 text-center text-sm text-green-400">
                      {project.completedTasks}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-mono font-medium ${
                            project.completionRate >= 80
                              ? 'text-green-400'
                              : project.completionRate >= 50
                              ? 'text-yellow-400'
                              : 'text-red-400'
                          }`}
                        >
                          {project.completionRate}%
                        </span>
                        {project.completionRate >= 80 ? (
                          <ArrowUpRight size={14} className="text-green-400" />
                        ) : project.completionRate >= 50 ? (
                          <ArrowUpRight size={14} className="text-yellow-400" />
                        ) : (
                          <ArrowDownRight size={14} className="text-red-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-32 h-2 bg-[#252833] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {sorted.length === 0 && (
          <div className="py-12 text-center">
            <BarChart3 size={32} className="mx-auto text-[#333847] mb-3" />
            <p className="text-sm text-[#475569]">暂无项目数据</p>
          </div>
        )}
      </div>
    </div>
  )
}
