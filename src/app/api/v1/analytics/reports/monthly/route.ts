import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const now = new Date(); const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const where = { assigneeId: user.id, updatedAt: { gte: monthStart } }
  const [completed, created, total] = await Promise.all([
    prisma.task.count({ where: { ...where, status: TaskStatus.completed } }),
    prisma.task.count({ where: { ...where, createdAt: { gte: monthStart } } }),
    prisma.task.count({ where: { assigneeId: user.id, createdAt: { gte: monthStart } } }),
  ])
  return success({ monthStart, completedThisMonth: completed, createdThisMonth: created, totalThisMonth: total, completionRate: total > 0 ? Math.round((completed / total) * 100) : 0 })
}
