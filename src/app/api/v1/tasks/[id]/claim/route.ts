import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'
import { resolveReviewer } from '@/lib/org-scope'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.status !== TaskStatus.unplanned) return conflict('Task is not claimable')
  const member = await prisma.projectMember.findFirst({ where: { projectId: task.projectId, userId: user.id } })
  if (!member) return forbidden('You are not a member of this project')
  const reviewerId = await resolveReviewer(task.projectId, user.id)
  const updated = await prisma.task.update({ where: { id: params.id, status: TaskStatus.unplanned }, data: { assigneeId: user.id, reviewerId, status: TaskStatus.pending } })
  return success(updated, 'Task claimed')
}
