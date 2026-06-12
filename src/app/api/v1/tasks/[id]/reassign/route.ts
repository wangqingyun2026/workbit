import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, forbidden, badRequest } from '@/lib/api-response'
import { canAssignTo, resolveReviewer } from '@/lib/org-scope'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { newAssigneeId } = await req.json()
  if (!newAssigneeId) return badRequest('newAssigneeId is required')
  if (!await canAssignTo(user.id, newAssigneeId) && !user.roles.includes('system_admin')) return forbidden('Cannot assign to this user')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  const reviewerId = await resolveReviewer(task.projectId, newAssigneeId)
  const updated = await prisma.task.update({ where: { id: params.id }, data: { assigneeId: newAssigneeId, reviewerId } })
  return success(updated, 'Task reassigned')
}
