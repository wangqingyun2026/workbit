'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Users,
  TrendingUp,
  Activity,
  AlertTriangle,
  Building2,
  ArrowUpRight,
} from 'lucide-react'

export default function TeamAnalyticsPage() {
  const [data, setData] = useState<{ user?: { name: string; department?: { name: string } }; userId: string; taskCount: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/v1/analytics/team')
      .then((r) => r.json())
      .then((json) => {
        if (json.error) {
          setError(json.error)
        } else {
          setData(json.data || [])
        }
        setLoading(false)
      })
      .catch(() => {
        setError('加载失败')
        setLoading(false)
      })
  }, [])

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => b.taskCount - a.taskCount)
  }, [data])

  const totalTasks = useMemo(() => data.reduce((s, m) => s + m.taskCount, 0), [data])
  const maxTasks = Math.max(...data.map((m) => m.taskCount), 1)

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <AlertTriangle size={40} className="mx-auto text-yellow-400 mb-3" />
          <p className="text-lg font-semibold text-[#f1f5f9] mb-2">权限不足</p>
          <p className="text-sm text-[#64748b]">
            您需要系统管理员、部门负责人或团队负责人权限才能查看团队分析
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">团队分析</h1>
          <p className="text-sm text-[#64748b] mt-0.5">团队成员任务分布与效率概览</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-indigo-400" />
            <span className="text-xs text-[#64748b]">团队成员</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{data.length}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={16} className="text-blue-400" />
            <span className="text-xs text-[#64748b]">总任务数</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{totalTasks}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-green-400" />
            <span className="text-xs text-[#64748b]">人均任务</span>
          </div>
          <p className="text-2xl font-bold text-green-400">
            {data.length > 0 ? (totalTasks / data.length).toFixed(1) : '0'}
          </p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <ArrowUpRight size={16} className="text-purple-400" />
            <span className="text-xs text-[#64748b]">最大负载</span>
          </div>
          <p className="text-2xl font-bold text-purple-400">{maxTasks}</p>
        </div>
      </div>

      {/* Member List */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#252833]">
          <h2 className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
            <Users size={18} className="text-indigo-400" />
            成员任务分布
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#252833]">
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">#</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">成员</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">部门</th>
                <th className="text-center px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">任务数</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">负载分布</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((member, idx) => {
                const pct = member.taskCount > 0 ? (member.taskCount / maxTasks) * 100 : 0
                return (
                  <tr
                    key={member.userId}
                    className="border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3 text-xs text-[#475569]">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/org/users/${member.userId}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-medium text-indigo-400">
                            {member.user?.name?.charAt(0) || '?'}
                          </span>
                        </div>
                        <span className="text-sm text-[#e2e8f0] group-hover:text-indigo-400 transition-colors">
                          {member.user?.name || '未知'}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-[#94a3b8] flex items-center gap-1">
                        <Building2 size={12} />
                        {member.user?.department?.name || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-[#e2e8f0]">{member.taskCount}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="w-40 h-2 bg-[#252833] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor:
                              pct > 80 ? '#ef4444' : pct > 50 ? '#eab308' : '#6366f1',
                          }}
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
            <Users size={32} className="mx-auto text-[#333847] mb-3" />
            <p className="text-sm text-[#475569]">暂无团队数据</p>
          </div>
        )}
      </div>
    </div>
  )
}
