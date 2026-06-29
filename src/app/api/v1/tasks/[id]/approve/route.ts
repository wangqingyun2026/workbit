import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden } from '@/lib/api-response'
import { TaskStatus, ReviewAction, NotificationType } from '@prisma/client'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.reviewerId !== user.id && !user.roles.includes('company_head')) return forbidden('Only the assigned reviewer can approve')
  const reviewableStatuses: TaskStatus[] = [TaskStatus.in_review, TaskStatus.pending_approval]
  if (!reviewableStatuses.includes(task.status))
    return conflict('Task is not reviewable')

  if (task.status === TaskStatus.in_review) {
    // in_review → completed
    const [updated] = await prisma.$transaction([
      prisma.task.update({ where: { id: params.id, status: TaskStatus.in_review }, data: { status: TaskStatus.completed, completedAt: new Date() } }),
      prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.approve } }),
    ])
    await prisma.notification.create({
      data: {
        userId: task.assigneeId ?? task.creatorId,
        type: NotificationType.review_result,
        title: '任务审核通过',
        content: `任务「${task.title}」已通过`,
      },
    })
    return success(updated, 'Task approved')
  } else {
    // pending_approval → unplanned
    const [updated] = await prisma.$transaction([
      prisma.task.update({ where: { id: params.id, status: TaskStatus.pending_approval }, data: { status: TaskStatus.unplanned } }),
      prisma.taskReview.create({ data: { taskId: params.id, reviewerId: user.id, action: ReviewAction.approve } }),
    ])
    await prisma.notification.create({
      data: {
        userId: task.creatorId,
        type: NotificationType.review_result,
        title: '任务审核通过',
        content: `任务「${task.title}」已通过审核，可继续分配`,
      },
    })
    return success(updated, 'Task approved (pending_approval → unplanned)')
  }
}
