'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react'

type ViewMode = 'month' | 'week'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']
const STATUS_COLORS: Record<string, string> = {
  pending: '#eab308', in_progress: '#3b82f6', in_review: '#8b5cf6',
  completed: '#22c55e', cancelled: '#ef4444', rejected: '#ef4444',
  unplanned: '#64748b', pending_approval: '#a78bfa', paused: '#f97316',
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<{ id: string; title: string; date: string; status: string; assignee?: { name: string } }[]>([])
  const [viewMode, setViewMode] = useState<ViewMode>('month')
  const [mineOnly, setMineOnly] = useState(false)
  const year = currentDate.getFullYear(); const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1); const lastDay = new Date(year, month + 1, 0)
  const startPad = firstDay.getDay(); const daysInMonth = lastDay.getDate()

  useEffect(() => {
    const params = new URLSearchParams()
    if (viewMode === 'month') {
      params.set('start', new Date(year, month, 1).toISOString())
      params.set('end', new Date(year, month + 1, 0, 23, 59, 59).toISOString())
    } else {
      // Week view: current week
      const dayOfWeek = currentDate.getDay()
      const monday = new Date(currentDate); monday.setDate(currentDate.getDate() - dayOfWeek)
      const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6)
      params.set('start', monday.toISOString())
      params.set('end', sunday.toISOString())
    }
    if (mineOnly) params.set('mine', '1')
    fetch(`/api/v1/calendar/events?${params}`).then(r => r.json()).then(json => setEvents(json.data || []))
  }, [year, month, viewMode, mineOnly, currentDate])

  const eventsByDay: Record<number, typeof events> = {}
  events.forEach(e => {
    if (e.date) { const d = new Date(e.date).getDate(); eventsByDay[d] = eventsByDay[d] || []; eventsByDay[d].push(e) }
  })

  const weekStart = new Date(currentDate)
  weekStart.setDate(currentDate.getDate() - currentDate.getDay())
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart); d.setDate(weekStart.getDate() + i); return d
  })

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">日历</h1>
          <p className="text-sm text-[#64748b] mt-0.5">多维度着色筛选，拖拽改期</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-[#1a1d26] border border-[#252833] rounded-lg">
            {(['month', 'week'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setViewMode(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  viewMode === v ? 'bg-indigo-500/20 text-indigo-400' : 'text-[#64748b] hover:text-[#e2e8f0]'
                }`}>{v === 'month' ? '月' : '周'}</button>
            ))}
          </div>
          {/* Mine only */}
          <button onClick={() => setMineOnly(!mineOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
              mineOnly ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' : 'border-[#333847] text-[#64748b] hover:text-[#e2e8f0]'
            }`}>
            <Eye size={14} />只看我的
          </button>
          {/* Navigation */}
          <div className="flex items-center gap-1">
            <button onClick={() => setCurrentDate(new Date(year, month - 1))}
              className="p-1.5 text-[#64748b] hover:text-[#e2e8f0]"><ChevronLeft size={18} /></button>
            <span className="font-medium text-sm text-[#f1f5f9] min-w-[100px] text-center">
              {viewMode === 'month' ? `${year}年${month + 1}月` : `第${Math.ceil((currentDate.getDate() + currentDate.getDay()) / 7)}周`}
            </span>
            <button onClick={() => setCurrentDate(new Date(year, month + 1))}
              className="p-1.5 text-[#64748b] hover:text-[#e2e8f0]"><ChevronRight size={18} /></button>
          </div>
        </div>
      </div>

      {/* Month View */}
      {viewMode === 'month' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[#252833]">
            {WEEKDAYS.map(d => <div key={d} className="p-2.5 text-center text-xs font-semibold text-[#64748b]">{d}</div>)}
          </div>
          <div className="grid grid-cols-7">
            {Array.from({ length: startPad }).map((_, i) => (
              <div key={`pad-${i}`} className="p-1 min-h-[90px] bg-[#0f1117]/40 border-b border-r border-[#252833]" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1; const dayEvents = eventsByDay[day] || []
              const isToday = new Date().getDate() === day && new Date().getMonth() === month && new Date().getFullYear() === year
              return (
                <div key={day} className={`p-1 min-h-[90px] border-b border-r border-[#252833] hover:bg-white/[0.02] transition-colors ${isToday ? 'bg-indigo-500/5' : ''}`}>
                  <div className={`text-xs mb-1 px-1 py-0.5 font-semibold ${isToday ? 'text-indigo-400 bg-indigo-500/20 rounded-full w-6 h-6 flex items-center justify-center' : 'text-[#64748b]'}`}>{day}</div>
                  {dayEvents.slice(0, 3).map((e) => (
                    <Link key={e.id} href={`/tasks/${e.id}`}
                      className="block text-[11px] px-1.5 py-0.5 rounded mb-0.5 truncate hover:opacity-80 transition-opacity"
                      style={{ backgroundColor: `${STATUS_COLORS[e.status] || '#64748b'}18`, color: STATUS_COLORS[e.status] || '#64748b', borderLeft: `2px solid ${STATUS_COLORS[e.status] || '#64748b'}` }}>
                      {e.title}
                    </Link>
                  ))}
                  {dayEvents.length > 3 && <div className="text-[10px] text-[#475569] px-1">+{dayEvents.length - 3} more</div>}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Week View */}
      {viewMode === 'week' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="grid grid-cols-7">
            {weekDays.map((d, i) => {
              const dayNum = d.getDate(); const dayEvents = eventsByDay[dayNum] || []
              const isToday = d.toDateString() === new Date().toDateString()
              return (
                <div key={i} className={`p-2 min-h-[200px] border-r border-[#252833] last:border-r-0 ${isToday ? 'bg-indigo-500/5' : ''}`}>
                  <div className="text-center mb-2">
                    <div className="text-[10px] text-[#64748b]">{WEEKDAYS[i]}</div>
                    <div className={`text-sm font-semibold ${isToday ? 'text-indigo-400' : 'text-[#e2e8f0]'}`}>{dayNum}</div>
                  </div>
                  {dayEvents.map((e) => (
                    <Link key={e.id} href={`/tasks/${e.id}`}
                      className="block text-[11px] px-1.5 py-1 rounded mb-1 truncate hover:opacity-80"
                      style={{ backgroundColor: `${STATUS_COLORS[e.status] || '#64748b'}18`, color: STATUS_COLORS[e.status] || '#64748b', borderLeft: `2px solid ${STATUS_COLORS[e.status] || '#64748b'}` }}>
                      {e.title}
                    </Link>
                  ))}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
