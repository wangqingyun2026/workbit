import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const start = searchParams.get('start') ? new Date(searchParams.get('start')!) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const end = searchParams.get('end') ? new Date(searchParams.get('end')!) : new Date()
  const where = { assigneeId: user.id, createdAt: { gte: start, lte: end } }
  const [total, completed, cancelled, overdue] = await Promise.all([
    prisma.task.count({ where }), prisma.task.count({ where: { ...where, status: TaskStatus.completed } }),
    prisma.task.count({ where: { ...where, status: TaskStatus.cancelled } }),
    prisma.task.count({ where: { ...where, dueDate: { lt: new Date() }, status: { notIn: [TaskStatus.completed, TaskStatus.cancelled] } } }),
  ])
  const byStatus = await prisma.task.groupBy({ by: ['status'], where, _count: true })
  const rate = total > 0 ? Math.round((completed / (total - cancelled || 1)) * 10000) / 100 : 0
  return success({ totalTasks: total, completedTasks: completed, cancelledTasks: cancelled, overdueTasks: overdue, completionRate: rate, tasksByStatus: byStatus.map(s => ({ status: s.status, count: s._count })), period: { start, end } })
}
