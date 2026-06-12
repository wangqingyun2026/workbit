import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.assigneeId !== user.id) return forbidden('Only the assignee can start this task')
  if (task.status !== 'pending') return conflict('Task is not in pending status')
  const updated = await prisma.task.update({ where: { id: params.id, status: 'pending' }, data: { status: 'in_progress' } })
  return success(updated, 'Task started')
}
