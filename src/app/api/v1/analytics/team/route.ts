import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin') && !user.roles.includes('dept_leader') && !user.roles.includes('team_leader')) return forbidden('Insufficient permissions')
  const stats = await prisma.task.groupBy({ by: ['assigneeId'], _count: true })
  const userIds = stats.map(s => s.assigneeId).filter(Boolean)
  const users = await prisma.user.findMany({ where: { id: { in: userIds as string[] } }, select: { id: true, name: true, department: { select: { id: true, name: true } } } })
  return success(stats.map(s => ({ userId: s.assigneeId, user: users.find(u => u.id === s.assigneeId), taskCount: s._count })))
}
