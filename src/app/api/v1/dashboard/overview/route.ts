import { TaskStatus, ProjectStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const now = new Date()
  const [myTasks, reviewTasks, overdueTasks, activeProjects, myInitiatedCount, myInitiatedProjects] = await Promise.all([
    prisma.task.count({ where: { assigneeId: user.id, status: { notIn: [TaskStatus.completed, TaskStatus.cancelled] } } }),
    prisma.task.count({ where: { reviewerId: user.id, status: TaskStatus.in_review } }),
    prisma.task.count({ where: { assigneeId: user.id, dueDate: { lt: now }, status: { notIn: [TaskStatus.completed, TaskStatus.cancelled] } } }),
    prisma.project.count({ where: { members: { some: { userId: user.id } }, status: ProjectStatus.active } }),
    prisma.project.count({ where: { ownerId: user.id, status: ProjectStatus.pending_approval } }),
    prisma.project.findMany({
      where: { ownerId: user.id, status: ProjectStatus.pending_approval },
      include: {
        currentApprover: { select: { id: true, name: true } },
        approvals: { include: { approver: { select: { id: true, name: true } } }, orderBy: { level: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
  ])

  const recentTasks = await prisma.task.findMany({
    where: { assigneeId: user.id }, orderBy: { updatedAt: 'desc' }, take: 5,
    select: { id: true, title: true, status: true, priority: true, project: { select: { id: true, name: true } } },
  })

  return success({ myTasks, reviewTasks, overdueTasks, activeProjects, myInitiatedCount, myInitiatedProjects, recentTasks })
}
