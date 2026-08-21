'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Users,
  BarChart3,
  PieChart,
  Activity,
  Timer,
  Eye,
} from 'lucide-react'
import { format, subDays, eachDayOfInterval } from 'date-fns'

const STATUS_LABELS: Record<string, string> = {
  unplanned: '未排期',
  pending: '待处理',
  in_progress: '进行中',
  in_review: '待审核',
  completed: '已完成',
  rejected: '已驳回',
  cancelled: '已取消',
}

const STATUS_COLORS: Record<string, string> = {
  unplanned: '#475569',
  pending: '#eab308',
  in_progress: '#3b82f6',
  in_review: '#8b5cf6',
  completed: '#22c55e',
  rejected: '#ef4444',
  cancelled: '#64748b',
}

// ─── Donut Chart ─────────────────────────────────────────────────
function DonutChart({
  data,
  size = 160,
  thickness = 32,
}: {
  data: { label: string; value: number; color: string }[]
  size?: number
  thickness?: number
}) {
  const total = data.reduce((sum, d) => sum + d.value, 0)
  const radius = (size - thickness) / 2
  const center = size / 2

  let currentAngle = -Math.PI / 2

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke="#252833" strokeWidth={thickness} />
        </svg>
        <span className="text-xs text-[#475569] mt-2">暂无数据</span>
      </div>
    )
  }

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {data.map((d, i) => {
        const pct = d.value / total
        const angle = pct * 2 * Math.PI
        const startX = center + radius * Math.cos(currentAngle)
        const startY = center + radius * Math.sin(currentAngle)
        const endX = center + radius * Math.cos(currentAngle + angle)
        const endY = center + radius * Math.sin(currentAngle + angle)
        const largeArc = angle > Math.PI ? 1 : 0

        const path = [
          `M ${startX} ${startY}`,
          `A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY}`,
        ].join(' ')

        const result = path
        currentAngle += angle
        return (
          <path
            key={i}
            d={result}
            fill="none"
            stroke={d.color}
            strokeWidth={thickness}
            strokeLinecap="round"
          />
        )
      })}
      {/* Center text */}
      <text x={center} y={center - 6} textAnchor="middle" fill="#f1f5f9" fontSize="20" fontWeight="bold">
        {total}
      </text>
      <text x={center} y={center + 12} textAnchor="middle" fill="#64748b" fontSize="11">
        总计
      </text>
    </svg>
  )
}

// ─── Bar Chart ───────────────────────────────────────────────────
function BarChart({
  data,
  height = 160,
}: {
  data: { label: string; value: number; color: string }[]
  height?: number
}) {
  const maxValue = Math.max(...data.map((d) => d.value), 1)
  const barWidth = Math.max(20, Math.min(36, 300 / data.length))

  return (
    <div className="flex items-end gap-2" style={{ height: `${height}px` }}>
      {data.map((d, i) => {
        const barHeight = (d.value / maxValue) * (height - 24)
        return (
          <div key={i} className="flex flex-col items-center gap-1 flex-1">
            <span className="text-xs font-medium text-[#e2e8f0]">
              {d.value}
            </span>
            <div
              className="w-full rounded-t-md transition-all duration-300 hover:brightness-125"
              style={{
                height: `${Math.max(barHeight, 4)}px`,
                backgroundColor: d.color,
                maxWidth: `${barWidth}px`,
              }}
              title={`${d.label}: ${d.value}`}
            />
            <span className="text-xs text-[#475569] truncate w-full text-center">
              {d.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Sparkline ───────────────────────────────────────────────────
function Sparkline({
  data,
  width = 200,
  height = 48,
  color = '#6366f1',
}: {
  data: number[]
  width?: number
  height?: number
  color?: string
}) {
  if (data.length < 2) {
    return (
      <div className="flex items-center justify-center" style={{ width, height }}>
        <span className="text-xs text-[#475569]">数据不足</span>
      </div>
    )
  }

  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const range = max - min || 1
  const stepX = width / (data.length - 1)

  const points = data
    .map((v, i) => {
      const x = i * stepX
      const y = height - ((v - min) / range) * (height - 4) - 2
      return `${x},${y}`
    })
    .join(' ')

  const areaPoints = `0,${height} ${points} ${width},${height}`

  return (
    <svg width={width} height={height} className="flex-shrink-0">
      <defs>
        <linearGradient id={`grad-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#grad-${color.replace('#', '')})`} />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ─── Main Page ───────────────────────────────────────────────────
export default function StatsPage() {
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<{ name?: string; members?: { user?: { id: string; name: string; email: string } }[] } | null>(null)
  const [tasks, setTasks] = useState<{ id: string; title: string; status: string; priority?: string; assigneeId?: string; assignee?: { id: string; name: string }; dueDate?: string; estimatedHours?: number; actualHours?: number; completedAt?: string; project?: { name: string } }[]>([])
  const [members, setMembers] = useState<{ id: string; name: string; email: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [health, setHealth] = useState<{ overdueTasks?: unknown[]; memberLoads?: { userId: string; inProgressTasks: number; estimatedHours?: number }[]; riskLevel?: string; progressRate?: number } | null>(null)
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d'>('30d')

  useEffect(() => {
    async function load() {
      const [projRes, tasksRes] = await Promise.all([
        fetch(`/api/v1/projects/${projectId}`),
        fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=500`),
      ])
      const projJson = await projRes.json()
      const tasksJson = await tasksRes.json()

      setProject(projJson.data)
      setTasks(tasksJson.data?.list || [])
      // Extract unique members
      const memberMap = new Map<string, { id: string; name: string; email: string }>()
      const projMembers = projJson.data?.members || []
      projMembers.forEach((m: { user?: { id: string; name: string; email: string } }) => {
        if (m.user) memberMap.set(m.user.id, m.user)
      })
      setMembers(Array.from(memberMap.values()))
      // Fetch health
      fetch(`/api/v1/projects/${projectId}/health`).then(r => r.json()).then(j => setHealth(j.data)).catch(() => {})
      setLoading(false)
    }
    load()
  }, [projectId])

  // ─── Computed Stats ────────────────────────────────────────────
  const stats = useMemo(() => {
    const now = new Date()
    const total = tasks.length
    const completed = tasks.filter((t) => t.status === 'completed').length
    const cancelled = tasks.filter((t) => t.status === 'cancelled').length
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length
    const inReview = tasks.filter((t) => t.status === 'in_review').length
    const rejected = tasks.filter((t) => t.status === 'rejected').length
    const overdue = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== 'completed' && t.status !== 'cancelled'
    ).length

    const completionRate =
      total > 0 ? Math.round((completed / (total - cancelled || 1)) * 10000) / 100 : 0

    // Status distribution
    const statusDist = Object.entries(STATUS_LABELS)
      .map(([status, label]) => ({
        status,
        label,
        value: tasks.filter((t) => t.status === status).length,
        color: STATUS_COLORS[status] || '#475569',
      }))
      .filter((d) => d.value > 0)

    // Member workload
    const memberWorkload = members
      .map((m) => ({
        name: m.name || m.email,
        total: tasks.filter((t) => t.assigneeId === m.id).length,
        completed: tasks.filter((t) => t.assigneeId === m.id && t.status === 'completed').length,
        inProgress: tasks.filter((t) => t.assigneeId === m.id && t.status === 'in_progress').length,
      }))
      .filter((m) => m.total > 0)
      .sort((a, b) => b.total - a.total)

    // Daily completion trend
    const days = eachDayOfInterval({
      start: subDays(now, dateRange === '7d' ? 7 : dateRange === '90d' ? 90 : 30),
      end: now,
    })
    const dailyCompleted = days.map((day) => {
      const dayStr = format(day, 'yyyy-MM-dd')
      return tasks.filter(
        (t) => t.status === 'completed' && t.completedAt && format(new Date(t.completedAt), 'yyyy-MM-dd') === dayStr
      ).length
    })

    // Priority distribution
    const priorityDist = ['urgent', 'high', 'medium', 'low']
      .map((p) => ({
        label: { urgent: '紧急', high: '高', medium: '中', low: '低' }[p] || p,
        value: tasks.filter((t) => t.priority === p).length,
        color: { urgent: '#ef4444', high: '#f97316', medium: '#eab308', low: '#64748b' }[p] || '#475569',
      }))
      .filter((d) => d.value > 0)

    // Estimated vs actual hours
    const totalEstimated = tasks.reduce((sum, t) => sum + (t.estimatedHours || 0), 0)
    const totalActual = tasks.reduce((sum, t) => sum + (t.actualHours || 0), 0)

    return {
      total,
      completed,
      cancelled,
      inProgress,
      inReview,
      rejected,
      overdue,
      completionRate,
      statusDist,
      memberWorkload,
      dailyCompleted,
      priorityDist,
      totalEstimated,
      totalActual,
    }
  }, [tasks, members, dateRange])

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
        <div className="flex items-center gap-3">
          <Link
            href={`/projects/${projectId}`}
            className="text-[#64748b] hover:text-[#94a3b8] transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[#f1f5f9]">
              {project?.name || '项目统计'}
            </h1>
            <p className="text-sm text-[#64748b] mt-0.5">数据分析与仪表盘</p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-[#1a1d26] border border-[#252833] rounded-lg">
          {(['7d', '30d', '90d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                dateRange === range
                  ? 'bg-indigo-500/20 text-indigo-400'
                  : 'text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {range === '7d' ? '7天' : range === '90d' ? '90天' : '30天'}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={16} className="text-indigo-400" />
            <span className="text-xs text-[#64748b]">总任务</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 size={16} className="text-green-400" />
            <span className="text-xs text-[#64748b]">完成率</span>
          </div>
          <p className="text-2xl font-bold text-green-400">{stats.completionRate}%</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp size={16} className="text-blue-400" />
            <span className="text-xs text-[#64748b]">进行中</span>
          </div>
          <p className="text-2xl font-bold text-blue-400">{stats.inProgress}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Eye size={16} className="text-purple-400" />
            <span className="text-xs text-[#64748b]">待审核</span>
          </div>
          <p className="text-2xl font-bold text-purple-400">{stats.inReview}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-red-400" />
            <span className="text-xs text-[#64748b]">已逾期</span>
          </div>
          <p className="text-2xl font-bold text-red-400">{stats.overdue}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-[#94a3b8]" />
            <span className="text-xs text-[#64748b]">参与成员</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{members.length}</p>
        </div>
      </div>

      {/* 项目健康度 */}
      {health && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={18} className={
              health.riskLevel === 'overdue' ? 'text-red-400' :
              health.riskLevel === 'approaching' ? 'text-yellow-400' : 'text-green-400'
            } />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">项目健康度</h2>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
              health.riskLevel === 'overdue' ? 'bg-red-500/10 text-red-400' :
              health.riskLevel === 'approaching' ? 'bg-yellow-500/10 text-yellow-400' :
              'bg-green-500/10 text-green-400'
            }`}>
              {health.riskLevel === 'overdue' ? '高风险' :
               health.riskLevel === 'approaching' ? '需关注' : '正常'}
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg bg-[#252833] p-3 text-center">
              <p className="text-xs text-[#64748b] mb-1">进度率</p>
              <p className="text-xl font-bold text-[#f1f5f9]">{Math.round((health.progressRate || 0) * 100)}%</p>
            </div>
            <div className="rounded-lg bg-[#252833] p-3 text-center">
              <p className="text-xs text-[#64748b] mb-1">逾期任务</p>
              <p className="text-xl font-bold text-red-400">{health.overdueTasks?.length || 0}</p>
            </div>
            {health.memberLoads?.slice(0, 2).map((ml: { userId: string; inProgressTasks: number; estimatedHours?: number }, i: number) => (
              <div key={i} className="rounded-lg bg-[#252833] p-3 text-center">
                <p className="text-xs text-[#64748b] mb-1 truncate">{ml.userId?.slice(0, 8)}...</p>
                <p className="text-sm font-medium text-[#e2e8f0]">{ml.inProgressTasks} 进行中</p>
                <p className="text-xs text-[#64748b]">{ml.estimatedHours || 0}h 预估</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <PieChart size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">状态分布</h2>
          </div>
          <div className="flex items-start gap-6">
            <DonutChart data={stats.statusDist} size={160} />
            <div className="space-y-2 flex-1">
              {stats.statusDist.map((d) => (
                <div key={d.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="text-sm text-[#94a3b8]">{d.label}</span>
                  </div>
                  <span className="text-sm font-medium text-[#e2e8f0]">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Completion Trend */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">完成趋势</h2>
          </div>
          <div className="flex items-center gap-4">
            <Sparkline data={stats.dailyCompleted} width={280} height={56} color="#6366f1" />
            <div className="space-y-1">
              <p className="text-xs text-[#64748b]">日均完成</p>
              <p className="text-lg font-bold text-[#f1f5f9]">
                {stats.dailyCompleted.length > 0
                  ? (stats.dailyCompleted.reduce((a, b) => a + b, 0) / stats.dailyCompleted.length).toFixed(1)
                  : '0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Member Workload */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">成员任务分布</h2>
          </div>
          {stats.memberWorkload.length > 0 ? (
            <div className="space-y-3">
              {stats.memberWorkload.map((m, idx) => {
                const maxTotal = stats.memberWorkload[0]?.total || 1
                const pct = (m.total / maxTotal) * 100
                return (
                  <div key={idx}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-[#cbd5e1]">{m.name}</span>
                      <span className="text-xs text-[#64748b]">
                        {m.completed}/{m.total} 完成
                      </span>
                    </div>
                    <div className="h-2 bg-[#252833] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-[#475569] text-center py-8">暂无成员任务数据</p>
          )}
        </div>

        {/* Hours & Priority */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Timer size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">工时与优先级</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="rounded-lg bg-[#252833] p-3 text-center">
              <p className="text-xs text-[#64748b] mb-1">预估工时</p>
              <p className="text-xl font-bold text-[#f1f5f9]">{stats.totalEstimated}h</p>
            </div>
            <div className="rounded-lg bg-[#252833] p-3 text-center">
              <p className="text-xs text-[#64748b] mb-1">实际工时</p>
              <p className="text-xl font-bold text-[#f1f5f9]">{stats.totalActual}h</p>
            </div>
          </div>
          {stats.priorityDist.length > 0 && (
            <div>
              <p className="text-xs text-[#64748b] mb-3">优先级分布</p>
              <BarChart data={stats.priorityDist} height={100} />
            </div>
          )}
        </div>
      </div>

      {/* Task Detail Table */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#252833] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">任务明细</h2>
          </div>
          <span className="text-xs text-[#64748b]">共 {tasks.length} 条</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[#252833]">
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  任务
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  状态
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  优先级
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  负责人
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  预估/实际
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                  截止日期
                </th>
              </tr>
            </thead>
            <tbody>
              {tasks.slice(0, 20).map((task) => (
                <tr
                  key={task.id}
                  className="border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/tasks/${task.id}`}
                      className="text-sm text-[#cbd5e1] hover:text-indigo-400 transition-colors line-clamp-1"
                    >
                      {task.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
                      style={{
                        backgroundColor: `${STATUS_COLORS[task.status]}20`,
                        color: STATUS_COLORS[task.status],
                      }}
                    >
                      {STATUS_LABELS[task.status] || task.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-[#94a3b8]">
                      {task.priority
                        ? ({ urgent: '紧急', high: '高', medium: '中', low: '低' } as Record<string,string>)[task.priority]
                        : '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-[#94a3b8]">
                      {task.assignee?.name || '-'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-[#94a3b8]">
                      {task.estimatedHours || '-'}h / {task.actualHours || '-'}h
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs text-[#94a3b8]">
                      {task.dueDate ? format(new Date(task.dueDate), 'MM/dd') : '-'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
