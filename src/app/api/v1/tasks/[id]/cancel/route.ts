import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

const CANCELLABLE: TaskStatus[] = [TaskStatus.unplanned, TaskStatus.pending, TaskStatus.in_progress]

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { reason } = await req.json()
  if (!reason) return badRequest('Cancel reason is required')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (!CANCELLABLE.includes(task.status)) return conflict(`Cannot cancel task in ${task.status} status`)
  const canCancel = task.assigneeId === user.id || task.creatorId === user.id || user.roles.includes('company_head') || user.roles.includes('dept_leader')
  if (!canCancel) return forbidden('Only assignee, creator, or superior can cancel')
  const updated = await prisma.task.update({ where: { id: params.id }, data: { status: TaskStatus.cancelled, cancelledAt: new Date(), cancelReason: reason } })
  return success(updated, 'Task cancelled')
}
