import { TaskStatus } from '@prisma/client'

export const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  pending_approval: ['unplanned', 'cancelled'],
  unplanned: ['pending', 'cancelled'],
  pending: ['in_progress', 'cancelled'],
  in_progress: ['in_review', 'paused', 'cancelled'],
  paused: ['in_progress', 'cancelled'],
  in_review: ['completed', 'rejected'],
  rejected: ['in_progress', 'cancelled'],
  completed: [],
  cancelled: [],
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function isTerminalState(status: TaskStatus): boolean {
  return ['completed', 'cancelled', 'rejected'].includes(status)
}
