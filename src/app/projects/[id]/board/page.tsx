'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  sortableKeyboardCoordinates,
  useSortable,
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowLeft,
  GripVertical,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  Circle,
  Play,
  Pause,
  Hourglass,
  Eye,
  XCircle,
  Ban,
  Plus,
  Search,
  Filter,
} from 'lucide-react'

// ─── Column Config ───────────────────────────────────────────────
const COLUMNS: {
  status: string
  label: string
  icon: React.ReactNode
  color: string
  bgColor: string
}[] = [
  { status: 'pending_approval', label: '待立项', icon: <Hourglass size={14} />, color: '#a78bfa', bgColor: 'bg-[#1a1d26]' },
  { status: 'unplanned', label: '未排期', icon: <Circle size={14} />, color: '#64748b', bgColor: 'bg-[#1a1d26]' },
  { status: 'pending', label: '待处理', icon: <AlertCircle size={14} />, color: '#eab308', bgColor: 'bg-[#1a1d26]' },
  { status: 'in_progress', label: '进行中', icon: <Play size={14} />, color: '#3b82f6', bgColor: 'bg-[#1a1d26]' },
  { status: 'paused', label: '已暂停', icon: <Pause size={14} />, color: '#f97316', bgColor: 'bg-[#1a1d26]' },
  { status: 'in_review', label: '待审核', icon: <Eye size={14} />, color: '#8b5cf6', bgColor: 'bg-[#1a1d26]' },
  { status: 'completed', label: '已完成', icon: <CheckCircle2 size={14} />, color: '#22c55e', bgColor: 'bg-[#1a1d26]' },
  { status: 'rejected', label: '已驳回', icon: <XCircle size={14} />, color: '#ef4444', bgColor: 'bg-[#1a1d26]' },
  { status: 'cancelled', label: '已取消', icon: <Ban size={14} />, color: '#64748b', bgColor: 'bg-[#1a1d26]' },
]

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  urgent: { label: '紧急', color: '#ef4444' },
  high: { label: '高', color: '#f97316' },
  medium: { label: '中', color: '#eab308' },
  low: { label: '低', color: '#64748b' },
}

// ─── Sortable Task Card ──────────────────────────────────────────
type BoardTask = {
  id: string; title: string; status: string; priority?: string
  assignee?: { id: string; name: string }
  dueDate?: string; sortOrder?: number; _count?: { childTasks: number }
}

function TaskCard({
  task,
  isDragging,
}: {
  task: BoardTask
  isDragging?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  const priority = task.priority ? PRIORITY_CONFIG[task.priority] : null

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group relative rounded-lg border border-[#252833] bg-[#1a1d26] p-3 cursor-grab active:cursor-grabbing hover:border-indigo-500/30 hover:shadow-lg transition-all duration-200"
    >
      <div className="flex items-start gap-2">
        <button
          {...attributes}
          {...listeners}
          className="mt-0.5 flex-shrink-0 text-[#475569] hover:text-[#94a3b8] transition-colors cursor-grab touch-none"
        >
          <GripVertical size={14} />
        </button>
        <div className="flex-1 min-w-0">
          <Link
            href={`/tasks/${task.id}`}
            className="text-sm font-medium text-[#f1f5f9] hover:text-indigo-400 line-clamp-2 transition-colors"
          >
            {task.title}
          </Link>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {priority && (
              <span
                className="inline-flex items-center gap-1 text-xs font-medium"
                style={{ color: priority.color }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priority.color }} />
                {priority.label}
              </span>
            )}
            {task.assignee && (
              <span className="inline-flex items-center gap-1 text-xs text-[#64748b]">
                <User size={12} />
                {task.assignee.name}
              </span>
            )}
          </div>
          {task.dueDate && (
            <div className="flex items-center gap-1 mt-2 text-xs text-[#475569]">
              <Clock size={12} />
              <span>{new Date(task.dueDate).toLocaleDateString('zh-CN')}</span>
            </div>
          )}
        </div>
      </div>
      {/* Subtask indicator */}
      {((task._count?.childTasks ?? 0) > 0) && (
        <div className="mt-2 text-xs text-[#475569]">
          {task._count?.childTasks ?? 0} 个子任务
        </div>
      )}
    </div>
  )
}

// ─── Column ──────────────────────────────────────────────────────
function Column({
  column,
  tasks,
  isOver,
}: {
  column: (typeof COLUMNS)[0]
  tasks: BoardTask[]
  isOver?: boolean
}) {
  return (
    <div
      className={`flex-shrink-0 w-80 rounded-xl border-2 p-3 flex flex-col min-h-[60vh] transition-colors duration-200 ${
        isOver ? 'border-indigo-500/60 bg-[#13151f]' : 'border-[#1e2130] bg-[#13151f]'
      }`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span style={{ color: column.color }}>{column.icon}</span>
          <h3 className="text-sm font-semibold text-[#e2e8f0]">{column.label}</h3>
        </div>
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#252833] text-xs font-medium text-[#94a3b8]">
          {tasks.length}
        </span>
      </div>

      {/* Task List */}
      <SortableContext
        items={tasks.map((t) => t.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="space-y-2 flex-1 overflow-y-auto">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
          {tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8 text-[#475569]">
              <p className="text-xs">拖拽任务到此处</p>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  )
}

// ─── Main Board Page ─────────────────────────────────────────────
export default function BoardPage() {
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<{ name?: string } | null>(null)
  const [tasks, setTasks] = useState<Record<string, BoardTask[]>>({})
  const [activeTask, setActiveTask] = useState<BoardTask | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  // Fetch project + tasks
  const fetchData = useCallback(async () => {
    const [projRes, tasksRes] = await Promise.all([
      fetch(`/api/v1/projects/${projectId}`),
      fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=200`),
    ])
    const projJson = await projRes.json()
    const tasksJson = await tasksRes.json()

    setProject(projJson.data)

    const grouped: Record<string, BoardTask[]> = {}
    COLUMNS.forEach((c) => {
      grouped[c.status] = []
    })
    ;(tasksJson.data?.list || []).forEach((t: BoardTask) => {
      if (grouped[t.status]) grouped[t.status].push(t)
    })
    setTasks(grouped)
    setLoading(false)
  }, [projectId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Drag handlers
  function handleDragStart(event: DragStartEvent) {
    const task = Object.values(tasks)
      .flat()
      .find((t) => t.id === event.active.id)
    setActiveTask(task || null)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    setActiveTask(null)

    if (!over) return

    const activeId = active.id as string
    const overId = over.id as string

    // Find which column the active task is in
    let activeColumn = ''
    let activeIndex = -1
    for (const [status, taskList] of Object.entries(tasks)) {
      const idx = taskList.findIndex((t) => t.id === activeId)
      if (idx !== -1) {
        activeColumn = status
        activeIndex = idx
        break
      }
    }

    // Determine target column and position
    let targetColumn = ''
    // Check if over is a column (status key) or a task id
    if (COLUMNS.some((c) => c.status === overId)) {
      targetColumn = overId
    } else {
      for (const [status, taskList] of Object.entries(tasks)) {
        if (taskList.some((t) => t.id === overId)) {
          targetColumn = status
          break
        }
      }
    }

    if (!targetColumn || !activeColumn) return

    // No change
    if (activeColumn === targetColumn && tasks[activeColumn][activeIndex]?.id === overId) return

    // Calculate previousSortOrder
    let prevOrder: string | undefined
    if (targetColumn === activeColumn) {
      const targetIdx = tasks[targetColumn].findIndex((t) => t.id === overId)
      if (targetIdx > 0) {
        prevOrder = tasks[targetColumn][targetIdx - 1].sortOrder != null ? String(tasks[targetColumn][targetIdx - 1].sortOrder) : undefined
      }
    } else {
      const targetIdx = tasks[targetColumn].findIndex((t) => t.id === overId)
      if (targetIdx >= 0 && targetIdx < tasks[targetColumn].length) {
        prevOrder = targetIdx > 0 ? (tasks[targetColumn][targetIdx - 1].sortOrder != null ? String(tasks[targetColumn][targetIdx - 1].sortOrder) : undefined) : undefined
      } else if (tasks[targetColumn].length > 0) {
        prevOrder = tasks[targetColumn][tasks[targetColumn].length - 1].sortOrder != null ? String(tasks[targetColumn][tasks[targetColumn].length - 1].sortOrder) : undefined
      }
    }

    // Optimistic update
    const newTasks = { ...tasks }
    const task = newTasks[activeColumn][activeIndex]
    newTasks[activeColumn] = newTasks[activeColumn].filter((t) => t.id !== activeId)
    task.status = targetColumn

    const targetIdx = tasks[targetColumn].findIndex((t) => t.id === overId)
    const insertIdx = targetIdx >= 0 ? targetIdx : newTasks[targetColumn].length
    newTasks[targetColumn] = [
      ...newTasks[targetColumn].slice(0, insertIdx),
      task,
      ...newTasks[targetColumn].slice(insertIdx),
    ]
    setTasks(newTasks)

    // API call
    try {
      await fetch(`/api/v1/tasks/${activeId}/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetColumn, previousSortOrder: prevOrder }),
      })
    } catch {
      fetchData() // Revert on error
    }
  }

  // Filter tasks by search
  const filteredTasks = searchQuery
    ? Object.fromEntries(
        Object.entries(tasks).map(([status, taskList]) => [
          status,
          taskList.filter((t) =>
            t.title.toLowerCase().includes(searchQuery.toLowerCase())
          ),
        ])
      )
    : tasks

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
              {project?.name || '项目看板'}
            </h1>
            <p className="text-sm text-[#64748b] mt-0.5">看板视图</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索任务..."
              className="w-56 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[#64748b] hover:text-[#94a3b8] border border-[#333847] rounded-lg hover:border-[#475569] transition-colors">
            <Filter size={16} />
            筛选
          </button>

          <Link
            href={`/tasks/new?projectId=${projectId}`}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95"
          >
            <Plus size={16} />
            新建任务
          </Link>
        </div>
      </div>

      {/* Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-6 min-h-[65vh]">
          {COLUMNS.map((col) => (
            <Column
              key={col.status}
              column={col}
              tasks={filteredTasks[col.status] || []}
            />
          ))}
        </div>

        {/* Drag Overlay */}
        <DragOverlay>
          {activeTask ? (
            <div className="w-80 rounded-lg border border-indigo-500/60 bg-[#1e2130] p-3 shadow-2xl rotate-2">
              <div className="flex items-start gap-2">
                <GripVertical size={14} className="mt-0.5 text-[#94a3b8]" />
                <div>
                  <p className="text-sm font-medium text-[#f1f5f9] line-clamp-2">
                    {activeTask.title}
                  </p>
                  {activeTask.assignee && (
                    <span className="inline-flex items-center gap-1 mt-1 text-xs text-[#64748b]">
                      <User size={12} />
                      {activeTask.assignee.name}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
