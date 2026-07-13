import { ProjectStatus, TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const projects = await prisma.project.findMany({ where: { status: { not: ProjectStatus.archived } }, select: { id: true, name: true, status: true, _count: { select: { tasks: true } }, tasks: { select: { status: true } } } })
  return success(projects.map(p => {
    const completed = p.tasks.filter(t => t.status === TaskStatus.completed).length
    const cancelled = p.tasks.filter(t => t.status === TaskStatus.cancelled).length
    const total = p.tasks.length
    return { id: p.id, name: p.name, status: p.status, totalTasks: total, completedTasks: completed, completionRate: total > 0 ? Math.round((completed / (total - cancelled || 1)) * 10000) / 100 : 0 }
  }))
}
