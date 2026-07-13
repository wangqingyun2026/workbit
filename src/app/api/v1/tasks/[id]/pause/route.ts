import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound, forbidden, conflict } from '@/lib/api-response'
import { canTransition } from '@/lib/task-machine'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  let body: { pauseReason?: string }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }

  const { pauseReason } = body
  if (!pauseReason || !pauseReason.trim()) return badRequest('pauseReason is required')

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true, status: true, assigneeId: true, project: { select: { ownerId: true } } },
  })
  if (!task) return notFound('Task not found')

  // Only assignee or project owner can pause
  const isAssignee = task.assigneeId === user.id
  const isOwner = task.project.ownerId === user.id
  if (!isAssignee && !isOwner) return forbidden('Only task assignee or project owner can pause')

  if (!canTransition(task.status, TaskStatus.paused)) {
    return badRequest(`Cannot pause task in status: ${task.status}`)
  }

  // Optimistic lock: only update if status hasn't changed
  const now = new Date()
  const updated = await prisma.task.updateMany({
    where: { id: params.id, status: task.status },
    data: { status: TaskStatus.paused, pausedAt: now, pauseReason: pauseReason.trim() },
  })

  if (updated.count === 0) {
    return conflict('Task status has changed, please refresh')
  }

  const refreshed = await prisma.task.findUnique({ where: { id: params.id } })
  return success(refreshed, 'Task paused')
}
