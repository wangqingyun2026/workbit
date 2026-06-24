import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('company_head')) return forbidden('Only the assigned reviewer can approve')
  if (task.status !== 'in_review') return conflict('Task is not in review')
  const [updated] = await prisma.$transaction([
    prisma.task.update({ where: { id: params.id, status: 'in_review' }, data: { status: 'completed', completedAt: new Date() } }),
    prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: 'approve' } }),
  ])
  return success(updated, 'Task approved')
}
