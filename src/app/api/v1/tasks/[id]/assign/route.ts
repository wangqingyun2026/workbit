import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, conflict, badRequest } from '@/lib/api-response'
import { canAssignTo, resolveReviewer } from '@/lib/org-scope'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { assigneeId } = await req.json()
  if (!assigneeId) return badRequest('assigneeId is required')
  if (!user.roles.includes('company_head') && !await canAssignTo(user.id, assigneeId)) return forbidden('Cannot assign to this user')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.status !== TaskStatus.unplanned) return conflict('Task is not in unplanned status')
  const reviewerId = await resolveReviewer(task.projectId, assigneeId)
  const updated = await prisma.task.update({ where: { id: params.id, status: TaskStatus.unplanned }, data: { assigneeId, reviewerId, status: TaskStatus.pending } })
  return success(updated, 'Task assigned')
}
