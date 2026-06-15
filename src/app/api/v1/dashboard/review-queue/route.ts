import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const where = { reviewerId: user.id, status: TaskStatus.in_review }
  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, select: { id: true, title: true, priority: true, createdAt: true, assignee: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' }, skip: (page - 1) * pageSize, take: pageSize }),
    prisma.task.count({ where }),
  ])
  return paginated(tasks, total, page, pageSize)
}
