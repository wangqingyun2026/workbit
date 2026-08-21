import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict } from '@/lib/api-response'
import { isTerminalState } from '@/lib/task-machine'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    include: {
      project: { select: { id: true, name: true } },
      creator: { select: { id: true, name: true, avatar: true } },
      assignee: { select: { id: true, name: true, avatar: true, department: { select: { id: true, name: true } } } },
      reviewer: { select: { id: true, name: true, avatar: true } },
      parentTask: { select: { id: true, title: true } },
      childTasks: { select: { id: true, title: true, status: true, assignee: { select: { id: true, name: true } } }, orderBy: { sortOrder: 'asc' } },
      collaborators: { include: { user: { select: { id: true, name: true, avatar: true } } } },
      reviews: { include: { reviewer: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } },
    },
  })
  if (!task) return notFound('Task not found')
  return success(task)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const body = await req.json()

  // FR-TASK-004：终态任务不可编辑，须 restart 后再编辑
  const existing = await prisma.task.findUnique({ where: { id: params.id }, select: { status: true } })
  if (!existing) return notFound('Task not found')
  if (isTerminalState(existing.status)) return conflict('Task is in terminal state, restart before editing')

  const updateData: Record<string, unknown> = {}
  if (body.title !== undefined) updateData.title = body.title
  if (body.description !== undefined) updateData.description = body.description
  if (body.priority !== undefined) updateData.priority = body.priority
  if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null
  if (body.estimatedHours !== undefined) updateData.estimatedHours = body.estimatedHours
  const task = await prisma.task.update({ where: { id: params.id }, data: updateData })
  return success(task, 'Task updated')
}
