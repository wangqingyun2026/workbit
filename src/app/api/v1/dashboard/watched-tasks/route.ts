import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20')))

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where: {
        watchers: { some: { userId: user.id } },
      },
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        assignee: { select: { id: true, name: true, avatar: true } },
        project: { select: { id: true, name: true } },
        taskTags: { include: { tag: { select: { id: true, name: true, color: true } } } },
      },
    }),
    prisma.task.count({
      where: {
        watchers: { some: { userId: user.id } },
      },
    }),
  ])

  return success({ list: tasks, total, page, pageSize })
}
