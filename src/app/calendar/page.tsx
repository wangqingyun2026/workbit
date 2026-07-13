'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<any[]>([])
  const year = currentDate.getFullYear(); const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1); const lastDay = new Date(year, month + 1, 0)
  const startPad = firstDay.getDay(); const daysInMonth = lastDay.getDate()
  const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

  useEffect(() => {
    const start = new Date(year, month, 1).toISOString(); const end = new Date(year, month + 1, 0).toISOString()
    fetch(`/api/v1/calendar/events?start=${start}&end=${end}`).then(r => r.json()).then(json => setEvents(json.data || []))
  }, [year, month])

  const eventsByDay: Record<number, any[]> = {}
  events.forEach(e => { if (e.date) { const d = new Date(e.date).getDate(); eventsByDay[d] = eventsByDay[d] || []; eventsByDay[d].push(e) } })

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">日历</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setCurrentDate(new Date(year, month - 1))} className="px-3 py-1 border rounded text-sm">← 上月</button>
          <span className="font-medium">{year}年{month + 1}月</span>
          <button onClick={() => setCurrentDate(new Date(year, month + 1))} className="px-3 py-1 border rounded text-sm">下月 →</button>
        </div>
      </div>
      <div className="bg-card rounded-lg border border-border">
        <div className="grid grid-cols-7 border-b border-border">
          {WEEKDAYS.map(d => <div key={d} className="p-2 text-center text-sm font-medium text-muted-foreground">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: startPad }).map((_, i) => <div key={`pad-${i}`} className="p-2 min-h-[80px] bg-secondary/40 border-b border-r border-border" />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1; const dayEvents = eventsByDay[day] || []
            return (
              <div key={day} className="p-1 min-h-[80px] border-b border-r border-border hover:bg-secondary/40">
                <div className="text-xs text-muted-foreground mb-1">{day}</div>
                {dayEvents.slice(0, 3).map((e: any) => (
                  <Link key={e.id} href={`/tasks/${e.id}`} className="block text-xs px-1 py-0.5 rounded mb-0.5 truncate bg-primary/15 hover:text-primary">{e.title}</Link>
                ))}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
