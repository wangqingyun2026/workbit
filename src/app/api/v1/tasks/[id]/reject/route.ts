import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'
import { TaskStatus, ReviewAction, NotificationType } from '@prisma/client'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { comment } = await req.json()
  if (!comment) return badRequest('Review comment is required when rejecting')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('company_head')) return forbidden('Only the assigned reviewer can reject')
  const reviewableStatuses: TaskStatus[] = [TaskStatus.in_review, TaskStatus.pending_approval]
  if (!reviewableStatuses.includes(task.status))
    return conflict('Task is not reviewable')

  if (task.status === TaskStatus.in_review) {
    // in_review → rejected
    const [updated] = await prisma.$transaction([
      prisma.task.update({ where: { id: params.id, status: TaskStatus.in_review }, data: { status: TaskStatus.rejected } }),
      prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.reject, comment } }),
    ])
    await prisma.notification.create({
      data: {
        userId: task.assigneeId ?? task.creatorId,
        type: NotificationType.review_result,
        title: '任务被驳回',
        content: `任务「${task.title}」被驳回：${comment}`,
      },
    })
    return success(updated, 'Task rejected')
  } else {
    // pending_approval → cancelled
    const [updated] = await prisma.$transaction([
      prisma.task.update({
        where: { id: params.id, status: TaskStatus.pending_approval },
        data: { status: TaskStatus.cancelled, cancelledAt: new Date(), cancelReason: comment },
      }),
      prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.reject, comment } }),
    ])
    await prisma.notification.create({
      data: {
        userId: task.creatorId,
        type: NotificationType.task_cancelled,
        title: '任务被驳回取消',
        content: `任务「${task.title}」审核未通过：${comment}`,
      },
    })
    return success(updated, 'Task rejected and cancelled')
  }
}
