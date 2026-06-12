import { TaskStatus } from '@prisma/client'

const VALID_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  unplanned: ['pending', 'cancelled'],
  pending: ['in_progress', 'cancelled'],
  in_progress: ['in_review', 'cancelled'],
  in_review: ['completed', 'rejected'],
  rejected: ['in_progress'],
  completed: [],
  cancelled: [],
}

export function canTransition(from: TaskStatus, to: TaskStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export function isTerminalState(status: TaskStatus): boolean {
  return ['completed', 'cancelled'].includes(status)
}
