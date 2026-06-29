import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, paginated, unauthorized, badRequest } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const status = searchParams.get('status')
  const productLineId = searchParams.get('productLineId')
  const search = searchParams.get('search')

  const where: any = {}
  if (status) where.status = status
  else where.status = { not: 'archived' }
  if (productLineId) where.productLineId = productLineId
  if (search)
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        productLine: { select: { id: true, name: true } },
        _count: { select: { members: true, tasks: true } },
      },
    }),
    prisma.project.count({ where }),
  ])
  return paginated(projects, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'project:create')
  if (denied) return denied

  const body = await req.json()
  const { name, description, productLineId, startDate, endDate, memberIds } = body
  if (!name) return badRequest('Project name is required')

  const project = await prisma.project.create({
    data: {
      name,
      description,
      ownerId: user.id,
      productLineId,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      members: {
        create: [
          { userId: user.id, role: 'owner' },
          ...(memberIds || []).map((uid: string) => ({
            userId: uid,
            role: 'member' as const,
          })),
        ],
      },
    },
    include: {
      owner: { select: { id: true, name: true } },
      members: {
        include: { user: { select: { id: true, name: true } } },
      },
    },
  })
  return success(project, 'Project created')
}
