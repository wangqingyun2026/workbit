'use client'
import { Button } from '@/components/ui/button'

interface RoleObj { id: string; name: string; code: string }
interface Props {
  task: any
  me: { id: string; roles?: RoleObj[] }
  onRefresh: () => void
}

export function TaskActionBar({ task, me, onRefresh }: Props) {
  const roleCodes = me.roles?.map((r) => r.code) ?? []
  const isAssignee = task.assigneeId === me.id
  const isCreator = task.creatorId === me.id
  const isReviewer = task.reviewerId === me.id || roleCodes.includes('company_head')
  const isProjectManager = roleCodes.includes('company_head') || roleCodes.includes('dept_leader')

  async function call(endpoint: string, body?: Record<string, unknown>) {
    const res = await fetch(`/api/v1/tasks/${task.id}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
    const json = await res.json()
    if (json.code === 0) onRefresh()
    else alert(json.message || '操作失败')
  }

  const s = task.status
  return (
    <div className="flex flex-wrap gap-2">
      {s === 'unplanned' && isProjectManager && (
        <Button size="sm" onClick={() => {
          const assigneeId = prompt('指派给（userId）')
          if (assigneeId) call('assign', { assigneeId })
        }}>分配</Button>
      )}
      {s === 'unplanned' && (
        <Button size="sm" onClick={() => call('claim')}>认领</Button>
      )}
      {s === 'pending' && isAssignee && (
        <Button size="sm" onClick={() => call('start')}>开始</Button>
      )}
      {s === 'in_progress' && isAssignee && (
        <Button size="sm" onClick={() => {
          const input = prompt('实际工时')
          if (input !== null) call('submit', { actualHours: Number(input) || 0 })
        }}>提交</Button>
      )}
      {s === 'in_review' && isReviewer && (
        <Button size="sm" onClick={() => call('approve')}>通过</Button>
      )}
      {s === 'in_review' && isReviewer && (
        <Button size="sm" variant="destructive" onClick={() => {
          const comment = prompt('驳回意见')
          if (comment) call('reject', { comment })
        }}>驳回</Button>
      )}
      {s === 'rejected' && isAssignee && (
        <Button size="sm" onClick={() => call('restart')}>重启</Button>
      )}
      {s === 'pending_approval' && isReviewer && (
        <Button size="sm" onClick={() => call('approve')}>审核通过</Button>
      )}
      {s === 'pending_approval' && isReviewer && (
        <Button size="sm" variant="destructive" onClick={() => {
          const comment = prompt('驳回原因')
          if (comment) call('reject', { comment })
        }}>审核驳回</Button>
      )}
      {['unplanned', 'pending', 'in_progress'].includes(s) && (isAssignee || isCreator || isProjectManager) && (
        <Button size="sm" variant="outline" onClick={() => {
          const reason = prompt('取消原因')
          if (reason) call('cancel', { reason })
        }}>取消</Button>
      )}
      {['pending', 'in_progress'].includes(s) && isProjectManager && (
        <Button size="sm" variant="outline" onClick={() => {
          const assigneeId = prompt('重新指派给（userId）')
          if (assigneeId) call('reassign', { assigneeId })
        }}>重分配</Button>
      )}
    </div>
  )
}
