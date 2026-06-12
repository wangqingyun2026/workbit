'use client'
import { useState, useEffect } from 'react'
import { StateBadge, PriorityBadge } from './StateBadge'
import Link from 'next/link'

const COLUMNS = [
  { status: 'unplanned', label: '未排期', color: 'bg-gray-50' },
  { status: 'pending', label: '待处理', color: 'bg-yellow-50' },
  { status: 'in_progress', label: '进行中', color: 'bg-blue-50' },
  { status: 'in_review', label: '待审核', color: 'bg-purple-50' },
  { status: 'completed', label: '已完成', color: 'bg-green-50' },
  { status: 'rejected', label: '已驳回', color: 'bg-red-50' },
  { status: 'cancelled', label: '已取消', color: 'bg-gray-50' },
]

export default function KanbanBoard({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<Record<string, any[]>>({})
  const [draggedTask, setDraggedTask] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=100`)
      .then(r => r.json()).then(json => {
        const grouped: Record<string, any[]> = {}
        COLUMNS.forEach(c => { grouped[c.status] = [] })
        ;(json.data?.list || []).forEach((t: any) => { grouped[t.status]?.push(t) })
        setTasks(grouped)
      })
  }, [projectId])

  function handleDragStart(task: any) { setDraggedTask(task) }

  async function handleDrop(targetStatus: string) {
    if (!draggedTask || draggedTask.status === targetStatus) return
    const tasksInCol = tasks[targetStatus] || []
    const prevOrder = tasksInCol.length > 0 ? tasksInCol[tasksInCol.length - 1].sortOrder : undefined
    await fetch(`/api/v1/tasks/${draggedTask.id}/move`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: targetStatus, previousSortOrder: prevOrder }),
    })
    // Refresh
    const res = await fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=100`)
    const json = await res.json()
    const grouped: Record<string, any[]> = {}
    COLUMNS.forEach(c => { grouped[c.status] = [] })
    ;(json.data?.list || []).forEach((t: any) => { grouped[t.status]?.push(t) })
    setTasks(grouped)
    setDraggedTask(null)
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 min-h-[60vh]">
      {COLUMNS.map(col => (
        <div key={col.status} className={`flex-shrink-0 w-72 rounded-lg ${col.color} border border-gray-200 p-3`}
          onDragOver={e => e.preventDefault()} onDrop={() => handleDrop(col.status)}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-sm text-gray-700">{col.label}</h3>
            <span className="text-xs text-gray-400">{(tasks[col.status] || []).length}</span>
          </div>
          <div className="space-y-2">
            {(tasks[col.status] || []).map(task => (
              <div key={task.id} draggable onDragStart={() => handleDragStart(task)}
                className="bg-white rounded-md border border-gray-200 p-3 cursor-grab hover:shadow-sm transition-shadow">
                <Link href={`/tasks/${task.id}`} className="text-sm font-medium text-gray-800 hover:text-blue-600 line-clamp-2">{task.title}</Link>
                <div className="flex items-center gap-2 mt-2 text-xs">
                  {task.priority && <PriorityBadge priority={task.priority} />}
                  {task.assignee && <span className="text-gray-400">{task.assignee.name}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
