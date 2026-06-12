'use client'

const STATE_MAP: Record<string, { label: string; color: string }> = {
  unplanned: { label: '未排期', color: 'bg-gray-100 text-gray-600' },
  pending: { label: '待处理', color: 'bg-yellow-50 text-yellow-700' },
  in_progress: { label: '进行中', color: 'bg-blue-50 text-blue-700' },
  in_review: { label: '待审核', color: 'bg-purple-50 text-purple-700' },
  completed: { label: '已完成', color: 'bg-green-50 text-green-700' },
  rejected: { label: '已驳回', color: 'bg-red-50 text-red-700' },
  cancelled: { label: '已取消', color: 'bg-gray-100 text-gray-500 line-through' },
}

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  urgent: { label: '紧急', color: 'text-red-600' },
  high: { label: '高', color: 'text-orange-600' },
  medium: { label: '中', color: 'text-yellow-600' },
  low: { label: '低', color: 'text-gray-400' },
}

export function StateBadge({ status }: { status: string }) {
  const s = STATE_MAP[status] || { label: status, color: 'bg-gray-100' }
  return <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${s.color}`}>{s.label}</span>
}

export function PriorityBadge({ priority }: { priority?: string | null }) {
  if (!priority) return null
  const p = PRIORITY_MAP[priority] || { label: priority, color: 'text-gray-400' }
  return <span className={`text-xs ${p.color}`}>● {p.label}</span>
}
