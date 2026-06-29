import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const now = new Date(); const weekStart = new Date(now); weekStart.setDate(now.getDate() - now.getDay()); weekStart.setHours(0, 0, 0, 0)
  const where = { assigneeId: user.id, updatedAt: { gte: weekStart } }
  const [completed, created, inProgress] = await Promise.all([
    prisma.task.findMany({ where: { ...where, status: TaskStatus.completed }, select: { id: true, title: true, project: { select: { name: true } } } }),
    prisma.task.findMany({ where: { ...where, createdAt: { gte: weekStart } }, select: { id: true, title: true, project: { select: { name: true } } } }),
    prisma.task.count({ where: { assigneeId: user.id, status: { in: [TaskStatus.in_progress, TaskStatus.in_review] } } }),
  ])
  return success({ weekStart, completedThisWeek: completed, createdThisWeek: created, inProgressNow: inProgress, summary: `本周完成 ${completed.length} 个任务，新增 ${created.length} 个任务，当前进行中 ${inProgress} 个` })
}
