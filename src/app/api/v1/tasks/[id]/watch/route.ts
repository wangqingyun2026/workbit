import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound, conflict } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'task:view')
  if (denied) return denied

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true },
  })
  if (!task) return notFound('Task not found')

  // Check for duplicate
  const existing = await prisma.taskWatcher.findUnique({
    where: { taskId_userId: { taskId: params.id, userId: user.id } },
  })
  if (existing) return conflict('Already watching this task')

  const watcher = await prisma.taskWatcher.create({
    data: { taskId: params.id, userId: user.id },
  })

  return success(watcher, 'Now watching task')
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const existing = await prisma.taskWatcher.findUnique({
    where: { taskId_userId: { taskId: params.id, userId: user.id } },
  })
  if (!existing) return notFound('Not watching this task')

  await prisma.taskWatcher.delete({
    where: { taskId_userId: { taskId: params.id, userId: user.id } },
  })

  return success(null, 'No longer watching task')
}
