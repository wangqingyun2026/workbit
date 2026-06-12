import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { paginated, unauthorized, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin') && !user.roles.includes('dept_leader'))
    return forbidden('Insufficient permissions')

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)

  const where: any = {}
  const entityType = searchParams.get('entityType')
  if (entityType) where.entityType = entityType
  const userId = searchParams.get('userId')
  if (userId) where.userId = userId

  const [logs, total] = await Promise.all([
    prisma.operationLog.findMany({
      where,
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.operationLog.count({ where }),
  ])

  return paginated(logs, total, page, pageSize)
}
