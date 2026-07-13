import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const status = searchParams.get('status')
  const where: Record<string, unknown> = { assigneeId: user.id }
  if (status) where.status = status

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, select: { id: true, title: true, status: true, priority: true, dueDate: true, project: { select: { id: true, name: true } } }, orderBy: { dueDate: { sort: 'asc', nulls: 'last' } }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.task.count({ where }),
  ])
  return paginated(tasks, total, page, pageSize)
}
