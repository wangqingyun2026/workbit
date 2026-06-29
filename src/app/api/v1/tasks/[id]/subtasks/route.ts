import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const subtasks = await prisma.task.findMany({ where: { parentTaskId: params.id }, select: { id: true, title: true, status: true, priority: true, assignee: { select: { id: true, name: true } }, sortOrder: true, dueDate: true }, orderBy: { sortOrder: 'asc' } })
  return success(subtasks)
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const parentTask = await prisma.task.findUnique({ where: { id: params.id } })
  if (!parentTask) return notFound('Parent task not found')
  const body = await req.json()
  const { title, description, priority, assigneeId, dueDate } = body
  if (!title) return badRequest('Subtask title is required')
  const lastSub = await prisma.task.findFirst({ where: { parentTaskId: params.id }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true } })
  const task = await prisma.task.create({ data: { projectId: parentTask.projectId, parentTaskId: params.id, title, description, priority, assigneeId, creatorId: user.id, dueDate: dueDate ? new Date(dueDate) : null, sortOrder: (lastSub?.sortOrder || 0) + 1000, status: TaskStatus.unplanned } })
  return success(task, 'Subtask created')
}
