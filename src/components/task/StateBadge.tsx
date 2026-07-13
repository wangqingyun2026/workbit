'use client'
import { Badge } from '@/components/ui/badge'

// 任务 9 态色（PRD §6.4 唯一来源，对应 globals.css --task-* 变量）
const STATE_MAP: Record<string, { label: string; color: string }> = {
  pending_approval: { label: '待审核', color: 'var(--task-pending-approval)' },
  unplanned: { label: '未排期', color: 'var(--task-unplanned)' },
  pending: { label: '待处理', color: 'var(--task-pending)' },
  in_progress: { label: '进行中', color: 'var(--task-in-progress)' },
  paused: { label: '已暂停', color: 'var(--task-paused)' },
  in_review: { label: '待验收', color: 'var(--task-in-review)' },
  completed: { label: '已完成', color: 'var(--task-completed)' },
  rejected: { label: '已驳回', color: 'var(--task-rejected)' },
  cancelled: { label: '已取消', color: 'var(--task-cancelled)' },
}

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  urgent: { label: '紧急', color: 'var(--danger)' },
  high: { label: '高', color: 'var(--warning)' },
  medium: { label: '中', color: 'var(--info)' },
  low: { label: '低', color: 'var(--text-tertiary)' },
}

export function StateBadge({ status }: { status: string }) {
  const s = STATE_MAP[status] || { label: status, color: 'var(--text-tertiary)' }
  return (
    <Badge
      variant="outline"
      className="border-transparent gap-1 font-medium"
      style={{ backgroundColor: `color-mix(in srgb, ${s.color} 15%, transparent)`, color: s.color }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: s.color }} />
      {s.label}
    </Badge>
  )
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority) return null
  const p = PRIORITY_MAP[priority] || { label: priority, color: 'var(--text-tertiary)' }
  return (
    <span className="text-xs inline-flex items-center gap-1" style={{ color: p.color }}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: p.color }} />
      {p.label}
    </span>
  )
}
