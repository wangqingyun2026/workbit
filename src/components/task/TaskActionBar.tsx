'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { GateDialog } from '@/components/ui/gate-dialog'
import { useToast } from '@/components/ui/toast'
import { isTerminalState } from '@/lib/task-machine'
import type { TaskStatus } from '@prisma/client'

interface RoleObj { id: string; name: string; code: string }

interface TaskItem {
  id: string; title: string; status: string; priority?: string
  assigneeId?: string; creatorId?: string; reviewerId?: string
  assignee?: { id: string; name: string }; creator?: { name: string }
  reviewer?: { id: string; name: string }; projectId?: string
  estimatedHours?: number; actualHours?: number
  dueDate?: string; description?: string
}

interface Props {
  task: TaskItem
  me: { id: string; roles?: RoleObj[] }
  onRefresh: () => void
}

/* ------------------------------------------------------------------ */
/*  门禁配置                                                           */
/* ------------------------------------------------------------------ */

const GATE_CONFIGS: Record<string, { title: string; fields: Array<{ name: string; label: string; type?: 'text' | 'number'; required: boolean }> }> = {
  submit: {
    title: '提交审核',
    fields: [{ name: 'actualHours', label: '实际工时（小时）', type: 'number', required: true }],
  },
  reject: {
    title: '驳回任务',
    fields: [{ name: 'comment', label: '驳回意见', required: true }],
  },
  cancel: {
    title: '取消任务',
    fields: [{ name: 'cancelReason', label: '取消原因', required: true }],
  },
  pause: {
    title: '暂停任务',
    fields: [{ name: 'pauseReason', label: '暂停原因', required: true }],
  },
}

/* ------------------------------------------------------------------ */
/*  Button 定义（按状态驱动）                                          */
/* ------------------------------------------------------------------ */

interface ActionBtn {
  label: string
  endpoint?: string
  gate?: string
  method?: 'POST' | 'PATCH' | 'DELETE'
  variant?: 'default' | 'destructive' | 'outline' | 'ghost'
  visible: boolean
}

/**
 * 根据任务当前状态和当前用户角色，计算可见的操作按钮列表。
 * 所有按钮显式按 VALID_TRANSITIONS 推导，保持与看板拖拽逻辑一致。
 */
function getActionButtons(task: TaskItem, me: { id: string; roles?: RoleObj[] }): ActionBtn[] {
  const s = task.status
  const roleCodes = me.roles?.map((r) => r.code) ?? []
  const isAssignee = task.assigneeId === me.id
  const isCreator = task.creatorId === me.id
  const isReviewer = task.reviewerId === me.id || roleCodes.includes('company_head')
  const isProjectManager = roleCodes.includes('company_head') || roleCodes.includes('dept_leader')
  const isTerminal = isTerminalState(s as TaskStatus)

  // 终态：无操作
  if (isTerminal) return []

  const buttons: ActionBtn[] = []

  /* ---- pending_approval ---- */
  if (s === 'pending_approval') {
    if (isReviewer) {
      buttons.push({ label: '审核通过', endpoint: 'approve', method: 'POST', variant: 'default', visible: true })
      buttons.push({ label: '审核驳回', gate: 'reject', variant: 'destructive', visible: true })
    }
  }

  /* ---- unplanned ---- */
  if (s === 'unplanned') {
    if (isProjectManager) {
      buttons.push({ label: '分配', endpoint: 'assign', method: 'POST', variant: 'default', visible: true })
    }
    buttons.push({ label: '认领', endpoint: 'claim', method: 'POST', variant: 'default', visible: true })
  }

  /* ---- pending ---- */
  if (s === 'pending') {
    if (isAssignee) {
      buttons.push({ label: '开始执行', endpoint: 'start', method: 'POST', variant: 'default', visible: true })
    }
  }

  /* ---- in_progress ---- */
  if (s === 'in_progress') {
    if (isAssignee) {
      buttons.push({ label: '提交审核', gate: 'submit', variant: 'default', visible: true })
    }
    if (isAssignee || isProjectManager) {
      buttons.push({ label: '暂停', gate: 'pause', variant: 'outline', visible: true })
    }
  }

  /* ---- paused ---- */
  if (s === 'paused') {
    if (isAssignee || isProjectManager) {
      buttons.push({ label: '恢复执行', endpoint: 'resume', method: 'POST', variant: 'default', visible: true })
    }
  }

  /* ---- in_review ---- */
  if (s === 'in_review') {
    if (isReviewer) {
      buttons.push({ label: '通过', endpoint: 'approve', method: 'POST', variant: 'default', visible: true })
      buttons.push({ label: '驳回', gate: 'reject', variant: 'destructive', visible: true })
    }
  }

  /* ---- rejected ---- */
  if (s === 'rejected') {
    if (isAssignee) {
      buttons.push({ label: '重启', endpoint: 'restart', method: 'POST', variant: 'default', visible: true })
    }
  }

  /* ---- 通用：取消（仅非终态非 pending_approval） ---- */
  const cancellable = ['unplanned', 'pending', 'in_progress', 'paused', 'rejected']
  if (cancellable.includes(s) && (isAssignee || isCreator || isProjectManager)) {
    buttons.push({ label: '取消', gate: 'cancel', variant: 'outline', visible: true })
  }

  /* ---- 通用：重分配 ---- */
  if (['pending', 'in_progress'].includes(s) && isProjectManager) {
    buttons.push({ label: '重分配', endpoint: 'reassign', method: 'POST', variant: 'outline', visible: true })
  }

  return buttons.filter((b) => b.visible)
}

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export function TaskActionBar({ task, me, onRefresh }: Props) {
  const [gateKey, setGateKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [watching, setWatching] = useState<boolean | null>(null)
  const { toast } = useToast()

  /* ---- 拉取关注状态 ---- */
  useEffect(() => {
    fetch(`/api/v1/tasks/${task.id}/watchers`)
      .then((r) => r.json())
      .then((json) => {
        const watchers = json.data || []
        setWatching(watchers.some((w: { userId: string }) => w.userId === me.id))
      })
      .catch(() => {})
  }, [task.id, me.id])

  /* ---- API 调用 ---- */
  async function call(endpoint: string, body?: Record<string, unknown>, method = 'POST') {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${task.id}/${endpoint}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      })

      if (res.status === 409) {
        toast('warning', '状态已变更，请刷新')
        onRefresh()
        return
      }

      const json = await res.json()
      if (json.code === 0) {
        toast('success', json.message || '操作成功')
        onRefresh()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  /* ---- 关注/取消 ---- */
  async function toggleWatch() {
    if (watching === null) return
    if (watching) {
      const res = await fetch(`/api/v1/tasks/${task.id}/watch`, { method: 'DELETE' })
      const json = await res.json()
      if (json.code === 0) {
        setWatching(false)
        toast('success', '已取消关注')
      } else {
        toast('error', json.message || '操作失败')
      }
    } else {
      const res = await fetch(`/api/v1/tasks/${task.id}/watch`, { method: 'POST' })
      const json = await res.json()
      if (json.code === 0) {
        setWatching(true)
        toast('success', '已关注')
      } else {
        toast('error', json.message || '操作失败')
      }
    }
  }

  /* ---- 门禁确认 ---- */
  async function handleGateConfirm(values: Record<string, string>) {
    if (!gateKey) return
    setLoading(true)

    const body: Record<string, unknown> = {}
    if (gateKey === 'submit') body.actualHours = parseFloat(values.actualHours)
    else if (gateKey === 'reject') body.comment = values.comment
    else if (gateKey === 'pause') body.pauseReason = values.pauseReason
    else if (gateKey === 'cancel') body.cancelReason = values.cancelReason

    try {
      const res = await fetch(`/api/v1/tasks/${task.id}/${gateKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.status === 409) {
        toast('warning', '状态已变更，请刷新')
        onRefresh()
        return
      }

      const json = await res.json()
      if (json.code === 0) {
        toast('success', json.message || '操作成功')
        onRefresh()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setGateKey(null)
      setLoading(false)
    }
  }

  /* ---- 重分配 ---- */
  async function handleReassign() {
    const aid = prompt('重新指派给（输入用户ID）')
    if (!aid) return
    await call('reassign', { assigneeId: aid })
  }

  /* ---- 分配 ---- */
  async function handleAssign() {
    const aid = prompt('指派给（输入用户ID）')
    if (!aid) return
    await call('assign', { assigneeId: aid })
  }

  /* ---- 计算按钮 ---- */
  const buttons = getActionButtons(task, me)
  const gateConfig = gateKey ? GATE_CONFIGS[gateKey] : null

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {buttons.map((btn, i) => {
          // 分支：需要 prompt 的按钮
          if (btn.endpoint === 'assign') {
            return (
              <Button key={i} size="sm" variant={btn.variant} onClick={handleAssign} disabled={loading}>
                {btn.label}
              </Button>
            )
          }
          if (btn.endpoint === 'reassign') {
            return (
              <Button key={i} size="sm" variant={btn.variant} onClick={handleReassign} disabled={loading}>
                {btn.label}
              </Button>
            )
          }

          // 分支：门禁按钮
          if (btn.gate) {
            return (
              <Button
                key={i}
                size="sm"
                variant={btn.variant === 'destructive' ? 'destructive' : btn.variant === 'outline' ? 'outline' : 'default'}
                onClick={() => setGateKey(btn.gate!)}
                disabled={loading}
              >
                {btn.label}
              </Button>
            )
          }

          // 分支：直接 API 按钮
          if (btn.endpoint) {
            return (
              <Button
                key={i}
                size="sm"
                variant={btn.variant}
                onClick={() => call(btn.endpoint!)}
                disabled={loading}
              >
                {btn.label}
              </Button>
            )
          }

          return null
        })}

        {/* 关注按钮 */}
        {watching !== null && (
          <Button
            size="sm"
            variant="ghost"
            className="text-[#94a3b8]"
            onClick={toggleWatch}
          >
            {watching ? '★ 已关注' : '☆ 关注'}
          </Button>
        )}
      </div>

      {/* Gate Dialog */}
      <GateDialog
        open={gateKey !== null}
        title={gateConfig?.title ?? ''}
        fields={gateConfig?.fields ?? []}
        confirmLabel="确认"
        confirmVariant={gateKey === 'reject' || gateKey === 'cancel' ? 'destructive' : 'default'}
        loading={loading}
        onConfirm={handleGateConfirm}
        onCancel={() => setGateKey(null)}
      />
    </>
  )
}
