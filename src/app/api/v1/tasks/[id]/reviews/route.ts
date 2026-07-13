import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound } from '@/lib/api-response'

// FR-TASK-017~018 审核记录查看（F-TASK-04，v4.7 入 v1.0）：时间倒序，意见不可改删
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'task:view')
  if (denied) return denied

  const task = await prisma.task.findUnique({ where: { id: params.id }, select: { id: true } })
  if (!task) return notFound('Task not found')

  const reviews = await prisma.taskReview.findMany({
    where: { taskId: params.id },
    include: { reviewer: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  })

  return success(reviews)
}
