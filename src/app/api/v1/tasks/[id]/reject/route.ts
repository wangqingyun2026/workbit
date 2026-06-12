import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { comment } = await req.json()
  if (!comment) return badRequest('Review comment is required when rejecting')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('system_admin')) return forbidden('Only the assigned reviewer can reject')
  if (task.status !== 'in_review') return conflict('Task is not in review')
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: 'in_review' }, data: { status: 'rejected' } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: 'reject', comment } }),
  ])
  return success(updated, 'Task rejected')
}
