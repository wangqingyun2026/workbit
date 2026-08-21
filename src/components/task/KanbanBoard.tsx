'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core'
import { PriorityBadge } from './StateBadge'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { GateDialog } from '@/components/ui/gate-dialog'
import { useToast } from '@/components/ui/toast'
import { VALID_TRANSITIONS, canTransition } from '@/lib/task-machine'
import type { ToastType } from '@/components/ui/toast'
import type { TaskStatus } from '@prisma/client'

/* ------------------------------------------------------------------ */
/*  列定义                                                             */
/* ------------------------------------------------------------------ */

const COLUMNS = [
  { status: 'pending_approval', label: '待立项' },
  { status: 'unplanned', label: '未排期' },
  { status: 'pending', label: '待处理' },
  { status: 'in_progress', label: '进行中' },
  { status: 'paused', label: '已暂停' },
  { status: 'in_review', label: '待验收' },
  { status: 'completed', label: '已完成' },
  { status: 'rejected', label: '已驳回' },
  { status: 'cancelled', label: '已取消' },
] as const

/* ------------------------------------------------------------------ */
/*  门禁配置                                                           */
/* ------------------------------------------------------------------ */

type GateField = { name: string; label: string; type?: 'text' | 'number'; required: boolean }

const GATE_CONFIGS: Record<string, { title: string; fields: GateField[] }> = {
  submit: {
    title: '提交审核',
    fields: [{ name: 'actualHours', label: '实际工时（小时）', type: 'number', required: true }],
  },
  reject: {
    title: '驳回任务',
    fields: [{ name: 'comment', label: '驳回意见', required: true }],
  },
  pause: {
    title: '暂停任务',
    fields: [{ name: 'pauseReason', label: '暂停原因', required: true }],
  },
  cancel: {
    title: '取消任务',
    fields: [{ name: 'cancelReason', label: '取消原因', required: true }],
  },
}

type KanbanTask = {
  id: string; title: string; status: string; priority?: string
  assignee?: { id: string; name: string }
  project?: { id: string; name: string }
  dueDate?: string; estimatedHours?: number; sortOrder?: number
}

type GateAction = {
  gate: string
  task: KanbanTask
  targetStatus: string
}

/**
 * 根据源状态 → 目标状态，推导门禁动作
 */
function getGateAction(from: string, to: string): string | null {
  if (from === 'in_progress' && to === 'in_review') return 'submit'
  if (from === 'in_review' && to === 'rejected') return 'reject'
  if (from === 'in_progress' && to === 'paused') return 'pause'
  if (to === 'cancelled') return 'cancel'
  return null
}

/**
 * 获取从某个状态可流转到的目标状态列表
 */
export function getTaskTransitions(status: string): string[] {
  return VALID_TRANSITIONS[status as TaskStatus] ?? []
}

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export default function KanbanBoard({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<Record<string, KanbanTask[]>>({})
  const [activeTask, setActiveTask] = useState<KanbanTask | null>(null)
  const [, setMe] = useState<Record<string, unknown> | null>(null)
  const [gate, setGate] = useState<GateAction | null>(null)
  const [gateLoading, setGateLoading] = useState(false)
  const { toast } = useToast()

  /* dnd-kit sensors */
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  )

  /* ---- 当前用户 ---- */
  useEffect(() => {
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((j) => setMe(j.data))
      .catch(() => {})
  }, [])

  /* ---- 拉取任务 ---- */
  const fetchTasks = useCallback(() => {
    fetch(`/api/v1/tasks?projectId=${projectId}&pageSize=100`)
      .then((r) => r.json())
      .then((json) => {
        const grouped: Record<string, KanbanTask[]> = {}
        COLUMNS.forEach((c) => { grouped[c.status] = [] })
        ;(json.data?.list || []).forEach((t: KanbanTask) => grouped[t.status]?.push(t))
        setTasks(grouped)
      })
      .catch(() => {})
  }, [projectId])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  /* ---- 拖拽事件 ---- */
  function handleDragStart(e: DragStartEvent) {
    const task = e.active.data.current?.task
    if (task) setActiveTask(task)
  }

  function handleDragEnd(e: DragEndEvent) {
    const { over } = e
    if (!over || !activeTask) {
      setActiveTask(null)
      return
    }

    const fromStatus = activeTask.status
    const toStatus = String(over.id)

    // 未移动
    if (fromStatus === toStatus) {
      setActiveTask(null)
      return
    }

    // 非法流转
    if (!canTransition(fromStatus as TaskStatus, toStatus as TaskStatus)) {
      const fromLabel = COLUMNS.find((c) => c.status === fromStatus)?.label ?? fromStatus
      const toLabel = COLUMNS.find((c) => c.status === toStatus)?.label ?? toStatus
      toast('warning' as ToastType, `不允许从「${fromLabel}」拖动到「${toLabel}」`)
      setActiveTask(null)
      return
    }

    // 门禁检查
    const gateAction = getGateAction(fromStatus, toStatus)
    if (gateAction) {
      setGate({ gate: gateAction, task: activeTask, targetStatus: toStatus })
      return
    }

    // 直接流转
    finalizeDrop(activeTask, toStatus)
    setActiveTask(null)
  }

  /* ---- 执行流转 ---- */
  async function finalizeDrop(
    task: KanbanTask,
    targetStatus: string,
    gateValues?: Record<string, string>,
  ) {
    try {
      if (gateValues && gate) {
        const config = GATE_CONFIGS[gate.gate]
        const body: Record<string, unknown> = {}
        for (const f of config.fields) {
          body[f.name] = f.type === 'number' ? parseFloat(gateValues[f.name]) : gateValues[f.name]
        }

        const res = await fetch(`/api/v1/tasks/${task.id}/${gate.gate}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })

        // 409 乐观锁
        if (res.status === 409) {
          toast('warning' as ToastType, '状态已变更，请刷新后重试')
          fetchTasks()
          return
        }

        const json = await res.json()
        if (json.code !== 0) {
          toast('error' as ToastType, json.message || '操作失败')
          return
        }
      } else {
        // 简单 move
        const tasksInCol = tasks[targetStatus] || []
        const prevOrder = tasksInCol.length > 0 ? tasksInCol[tasksInCol.length - 1].sortOrder : undefined

        const res = await fetch(`/api/v1/tasks/${task.id}/move`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: targetStatus, previousSortOrder: prevOrder }),
        })

        if (res.status === 409) {
          toast('warning' as ToastType, '状态已变更，请刷新后重试')
          fetchTasks()
          return
        }

        const json = await res.json()
        if (json.code !== 0) {
          toast('error' as ToastType, json.message || '操作失败')
          return
        }
      }

      toast('success' as ToastType, '操作成功')
      fetchTasks()
    } catch {
      toast('error' as ToastType, '网络错误，请重试')
    } finally {
      setGate(null)
      setActiveTask(null)
    }
  }

  /* ---- 门禁确认 ---- */
  async function handleGateConfirm(values: Record<string, string>) {
    if (!gate) return
    setGateLoading(true)
    await finalizeDrop(gate.task, gate.targetStatus, values)
    setGateLoading(false)
  }

  /* ---- 列合法性计算（拖拽中高亮/灰化） ---- */
  const legalColumns = useMemo(() => {
    if (!activeTask) return new Set<string>()
    return new Set(getTaskTransitions(activeTask.status))
  }, [activeTask])

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 overflow-x-auto pb-4 min-h-[60vh]">
          {COLUMNS.map((col) => {
            const list = tasks[col.status] || []
            const isSource = activeTask?.status === col.status
            const isLegal = activeTask ? legalColumns.has(col.status) || isSource : true
            const isIllegal = activeTask ? !isLegal : false

            return (
              <div
                key={col.status}
                data-droppable-id={col.status}
                className={`flex-shrink-0 w-72 rounded-lg border p-3 flex flex-col transition-all duration-200 ${
                  isIllegal && !isSource
                    ? 'bg-[#1a1d26]/40 border-[#2a2f3a]/30 opacity-40 grayscale'
                    : activeTask && isLegal && !isSource
                      ? 'bg-[#1a1d26] border-[#6366f1]/60 ring-1 ring-[#6366f1]/20 shadow-lg shadow-[#6366f1]/5'
                      : 'bg-[#1a1d26] border-[#2a2f3a]'
                }`}
              >
                {/* 列头 */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-2 rounded-full"
                      style={{
                        backgroundColor: `var(--task-${col.status})`,
                      }}
                    />
                    <h3 className="font-medium text-sm text-[#f1f5f9]">{col.label}</h3>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {list.length}
                  </Badge>
                </div>

                {/* 卡片列表 */}
                <div className="space-y-2 flex-1">
                  {list.map((task) => (
                    <DroppableArea
                      key={task.id}
                      task={task}
                      isActive={activeTask?.id === task.id}
                    />
                  ))}
                  {list.length === 0 && (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-xs text-[#64748b]">拖拽任务到此处</p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Drag Overlay —— 拖拽中的浮动卡片 */}
        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <div className="w-72 opacity-90 rotate-2 scale-105">
              <TaskCard task={activeTask} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Gate Dialog */}
      <GateDialog
        open={gate !== null}
        title={gate ? (GATE_CONFIGS[gate.gate]?.title ?? '') : ''}
        fields={gate ? GATE_CONFIGS[gate.gate]?.fields ?? [] : []}
        confirmLabel="确认"
        confirmVariant={gate?.gate === 'reject' || gate?.gate === 'cancel' ? 'destructive' : 'default'}
        loading={gateLoading}
        onConfirm={handleGateConfirm}
        onCancel={() => {
          setGate(null)
          setActiveTask(null)
        }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  子组件                                                             */
/* ------------------------------------------------------------------ */

import { useDraggable } from '@dnd-kit/core'

function TaskCard({ task }: { task: KanbanTask }) {
  return (
    <Card className="p-3 bg-[#232733] border-[#2a2f3a]">
      <div className="text-sm font-medium line-clamp-2 text-[#f1f5f9]">
        {task.title}
      </div>
      <div className="flex items-center gap-2 mt-2 text-xs text-[#94a3b8]">
        {task.priority && <PriorityBadge priority={task.priority} />}
        {task.assignee && <span>{task.assignee.name}</span>}
        {task.dueDate && new Date(task.dueDate) < new Date() && (
          <span className="text-red-500">逾期</span>
        )}
      </div>
    </Card>
  )
}

function DroppableArea({ task, isActive }: { task: KanbanTask; isActive: boolean }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: task.id,
    data: { task },
  })

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      className={`cursor-grab active:cursor-grabbing transition-shadow touch-none ${
        isActive ? 'opacity-30' : ''
      }`}
    >
      <Link
        href={`/tasks/${task.id}`}
        className="block"
        onClick={(e) => {
          // 拖拽中不跳转
          if (isActive) e.preventDefault()
        }}
      >
        <TaskCard task={task} />
      </Link>
    </div>
  )
}
