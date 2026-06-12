'use client'

import { useState, useEffect, useMemo } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  ZoomIn,
  ZoomOut,
  GanttChart,
} from 'lucide-react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isWithinInterval,
  isSameDay,
  differenceInDays,
  startOfWeek,
  endOfWeek,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'

// ─── Constants ───────────────────────────────────────────────────
const STATUS_COLORS: Record<string, string> = {
  unplanned: '#475569',
  pending: '#eab308',
  in_progress: '#3b82f6',
  in_review: '#8b5cf6',
  completed: '#22c55e',
  rejected: '#ef4444',
  cancelled: '#64748b',
}

const PRIORITY_STRIPES: Record<string, string> = {
  urgent: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#64748b',
}

// ─── Gantt Bar Component ─────────────────────────────────────────
function GanttBar({
  task,
  dayWidth,
  offsetDays,
  rowIndex,
  totalRows,
}: {
  task: any
  dayWidth: number
  offsetDays: number
  rowIndex: number
  totalRows: number
}) {
  const startDate = task.startDate ? new Date(task.startDate) : new Date(task.createdAt)
  const endDate = task.dueDate ? new Date(task.dueDate) : addMonths(startDate, 1)
  const duration = differenceInDays(endDate, startDate) + 1
  const left = differenceInDays(startDate, new Date(offsetDays)) * dayWidth
  const width = Math.max(duration * dayWidth, 4)
  const color = STATUS_COLORS[task.status] || '#475569'

  return (
    <div
      className="absolute h-7 rounded-md group cursor-pointer transition-all duration-150 hover:brightness-125 hover:shadow-lg"
      style={{
        left: `${left}px`,
        width: `${width}px`,
        top: `${rowIndex * 40 + 8}px`,
        backgroundColor: color,
        opacity: task.status === 'cancelled' ? 0.4 : 0.85,
        zIndex: 10,
      }}
      title={`${task.title} — ${format(startDate, 'MM/dd')} ~ ${format(endDate, 'MM/dd')}`}
    >
      <Link href={`/tasks/${task.id}`} className="block w-full h-full px-2 overflow-hidden">
        <span className="text-xs font-medium text-white truncate block leading-7">
          {task.title}
        </span>
      </Link>
      {/* Priority indicator */}
      {task.priority && task.priority !== 'low' && (
        <div
          className="absolute left-0 top-0 bottom-0 w-1 rounded-l-md"
          style={{ backgroundColor: PRIORITY_STRIPES[task.priority] }}
        />
      )}
    </div>
  )
}

// ─── Main Timeline Page ──────────────────────────────────────────
export default function TimelinePage() {
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [zoomLevel, setZoomLevel] = useState(1) // 1=month, 2=2weeks, 3=week

  // Fetch data
  useEffect(() => {
    async function load() {
      const [projRes, tasksRes] = await Promise.all([
        fetch(`/api/v1/projects/${projectId}`),
        fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=200`),
      ])
      const projJson = await projRes.json()
      const tasksJson = await tasksRes.json()
      setProject(projJson.data)
      setTasks(tasksJson.data?.list || [])
      setLoading(false)
    }
    load()
  }, [projectId])

  // Compute date range
  const dateRange = useMemo(() => {
    const baseStart = startOfMonth(currentMonth)
    const baseEnd = endOfMonth(currentMonth)
    // Extend based on zoom
    if (zoomLevel === 2) {
      // Show 2 weeks centered on current month start
      const mid = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 15)
      return {
        start: subMonths(mid, 0),
        end: addMonths(mid, 0),
        days: eachDayOfInterval({
          start: startOfWeek(mid, { locale: zhCN }),
          end: endOfWeek(addMonths(mid, 1), { locale: zhCN }),
        }),
      }
    }
    if (zoomLevel === 3) {
      const mid = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 15)
      return {
        start: startOfWeek(mid, { locale: zhCN }),
        end: endOfWeek(mid, { locale: zhCN }),
        days: eachDayOfInterval({
          start: startOfWeek(mid, { locale: zhCN }),
          end: endOfWeek(mid, { locale: zhCN }),
        }),
      }
    }
    // Default: full month + padding
    return {
      start: startOfWeek(baseStart, { locale: zhCN }),
      end: endOfWeek(baseEnd, { locale: zhCN }),
      days: eachDayOfInterval({
        start: startOfWeek(baseStart, { locale: zhCN }),
        end: endOfWeek(baseEnd, { locale: zhCN }),
      }),
    }
  }, [currentMonth, zoomLevel])

  const dayWidth = zoomLevel === 3 ? 48 : zoomLevel === 2 ? 28 : 20
  const headerHeight = 50
  const totalWidth = dateRange.days.length * dayWidth

  // Filter tasks with dates
  const tasksInRange = useMemo(() => {
    return tasks
      .filter((t) => {
        if (!t.startDate && !t.dueDate) return true
        const s = t.startDate ? new Date(t.startDate) : new Date(t.createdAt)
        const e = t.dueDate ? new Date(t.dueDate) : addMonths(s, 1)
        return (
          isWithinInterval(s, { start: dateRange.start, end: dateRange.end }) ||
          isWithinInterval(e, { start: dateRange.start, end: dateRange.end }) ||
          (s < dateRange.start && e > dateRange.end)
        )
      })
      .sort((a, b) => {
        const aStart = a.startDate ? new Date(a.startDate).getTime() : new Date(a.createdAt).getTime()
        const bStart = b.startDate ? new Date(b.startDate).getTime() : new Date(b.createdAt).getTime()
        return aStart - bStart
      })
  }, [tasks, dateRange])

  // Group by status for the left panel
  const groupedTasks = useMemo(() => {
    const grouped: Record<string, any[]> = {}
    tasksInRange.forEach((t) => {
      if (!grouped[t.status]) grouped[t.status] = []
      grouped[t.status].push(t)
    })
    return grouped
  }, [tasksInRange])

  // Flatten for row positioning
  const flatTasks = useMemo(() => {
    const order = ['unplanned', 'pending', 'in_progress', 'in_review', 'completed', 'rejected', 'cancelled']
    const result: any[] = []
    order.forEach((status) => {
      if (groupedTasks[status]) result.push(...groupedTasks[status])
    })
    return result
  }, [groupedTasks])

  const today = new Date()
  const todayOffset = differenceInDays(today, dateRange.start) * dayWidth + dayWidth / 2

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
              {project?.name || '项目时间线'}
            </h1>
            <p className="text-sm text-[#64748b] mt-0.5">甘特图视图</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Zoom controls */}
          <div className="flex items-center bg-[#1a1d26] border border-[#252833] rounded-lg">
            <button
              onClick={() => setZoomLevel(Math.max(1, zoomLevel - 1))}
              className="p-2 text-[#64748b] hover:text-[#e2e8f0] transition-colors"
              title="缩小"
            >
              <ZoomOut size={16} />
            </button>
            <span className="text-xs text-[#94a3b8] px-2">
              {zoomLevel === 1 ? '月' : zoomLevel === 2 ? '双周' : '周'}
            </span>
            <button
              onClick={() => setZoomLevel(Math.min(3, zoomLevel + 1))}
              className="p-2 text-[#64748b] hover:text-[#e2e8f0] transition-colors"
              title="放大"
            >
              <ZoomIn size={16} />
            </button>
          </div>

          {/* Month navigation */}
          <div className="flex items-center gap-1 bg-[#1a1d26] border border-[#252833] rounded-lg">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 text-[#64748b] hover:text-[#e2e8f0] transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="text-sm font-medium text-[#e2e8f0] px-3 min-w-[120px] text-center">
              {format(currentMonth, 'yyyy年 M月', { locale: zhCN })}
            </span>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 text-[#64748b] hover:text-[#e2e8f0] transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            onClick={() => setCurrentMonth(new Date())}
            className="px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
          >
            今天
          </button>
        </div>
      </div>

      {/* Statistics summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: '总任务', value: tasks.length, color: '#94a3b8' },
          { label: '已完成', value: tasks.filter((t) => t.status === 'completed').length, color: '#22c55e' },
          { label: '进行中', value: tasks.filter((t) => t.status === 'in_progress').length, color: '#3b82f6' },
          { label: '已逾期', value: tasks.filter((t) => t.dueDate && new Date(t.dueDate) < today && t.status !== 'completed' && t.status !== 'cancelled').length, color: '#ef4444' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4"
          >
            <p className="text-xs text-[#64748b]">{stat.label}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: stat.color }}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Timeline chart */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
        {/* Chart Header */}
        <div className="flex border-b border-[#252833]" style={{ height: `${headerHeight}px` }}>
          {/* Task list column */}
          <div className="w-64 flex-shrink-0 border-r border-[#252833] px-4 flex items-center">
            <span className="text-xs font-semibold text-[#94a3b8] uppercase tracking-wider">
              任务 ({flatTasks.length})
            </span>
          </div>

          {/* Timeline header */}
          <div className="flex-1 overflow-hidden">
            <div className="flex" style={{ width: `${totalWidth}px` }}>
              {dateRange.days.map((day, idx) => {
                const isToday = isSameDay(day, today)
                const isWeekend = day.getDay() === 0 || day.getDay() === 6
                return (
                  <div
                    key={idx}
                    className={`flex-shrink-0 flex flex-col items-center justify-center border-r border-[#1e2130] ${
                      isToday ? 'bg-indigo-500/10' : isWeekend ? 'bg-[#0f1117]/30' : ''
                    }`}
                    style={{ width: `${dayWidth}px` }}
                  >
                    <span
                      className={`text-xs ${
                        isToday ? 'text-indigo-400 font-bold' : 'text-[#475569]'
                      }`}
                    >
                      {format(day, 'd')}
                    </span>
                    <span className="text-[10px] text-[#333847]">
                      {format(day, 'EEE', { locale: zhCN })}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Chart Body */}
        <div className="flex max-h-[60vh] overflow-y-auto">
          {/* Task names */}
          <div className="w-64 flex-shrink-0 border-r border-[#252833]">
            {flatTasks.map((task, idx) => (
              <div
                key={task.id}
                className="h-10 px-4 flex items-center border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: STATUS_COLORS[task.status] || '#475569' }}
                  />
                  <Link
                    href={`/tasks/${task.id}`}
                    className="text-xs text-[#cbd5e1] truncate hover:text-indigo-400 transition-colors"
                  >
                    {task.title}
                  </Link>
                </div>
              </div>
            ))}
            {flatTasks.length === 0 && (
              <div className="h-32 flex items-center justify-center text-sm text-[#475569]">
                暂无任务数据
              </div>
            )}
          </div>

          {/* Gantt bars */}
          <div className="flex-1 overflow-x-auto">
            <div className="relative" style={{ width: `${totalWidth}px`, height: `${flatTasks.length * 40 + 40}px` }}>
              {/* Grid lines */}
              {dateRange.days.map((day, idx) => {
                const isToday = isSameDay(day, today)
                const isWeekend = day.getDay() === 0 || day.getDay() === 6
                return (
                  <div
                    key={idx}
                    className={`absolute top-0 bottom-0 border-r ${
                      isToday
                        ? 'border-indigo-500/30'
                        : isWeekend
                        ? 'border-[#1a1d26]'
                        : 'border-[#1e2130]'
                    }`}
                    style={{ left: `${idx * dayWidth}px`, width: `${dayWidth}px` }}
                  />
                )
              })}

              {/* Today line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-indigo-500 z-20"
                style={{ left: `${todayOffset}px` }}
              />

              {/* Task bars */}
              {flatTasks.map((task, idx) => (
                <GanttBar
                  key={task.id}
                  task={task}
                  dayWidth={dayWidth}
                  offsetDays={dateRange.start.getTime()}
                  rowIndex={idx}
                  totalRows={flatTasks.length}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap">
        <span className="text-xs text-[#475569]">状态：</span>
        {[
          { status: 'in_progress', label: '进行中' },
          { status: 'in_review', label: '待审核' },
          { status: 'completed', label: '已完成' },
          { status: 'pending', label: '待处理' },
          { status: 'rejected', label: '已驳回' },
        ].map((s) => (
          <div key={s.status} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 rounded"
              style={{ backgroundColor: STATUS_COLORS[s.status] }}
            />
            <span className="text-xs text-[#94a3b8]">{s.label}</span>
          </div>
        ))}
        <span className="text-[#333847] mx-2">|</span>
        <div className="flex items-center gap-1.5">
          <div className="w-0.5 h-4 bg-indigo-500" />
          <span className="text-xs text-[#94a3b8]">今天</span>
        </div>
      </div>
    </div>
  )
}
