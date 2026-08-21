import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'
import { childPathPrefix, invalidateDeptScopeCache } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const parentId = searchParams.get('parentId')
  const fields = searchParams.get('fields')

  const where: Record<string, unknown> = {}
  if (parentId !== null) where.parentId = parentId || null

  const departments = await prisma.department.findMany({
    where, orderBy: { sort: 'asc' },
    include: { _count: { select: { users: true, children: true } } },
  })

  if (fields === 'id,name') return success(departments.map(d => ({ id: d.id, name: d.name })))

  return success(departments.map(d => ({
    id: d.id, name: d.name, parentId: d.parentId, path: d.path,
    level: d.level, sort: d.sort,
    userCount: d._count.users, childCount: d._count.children, createdAt: d.createdAt,
  })))
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'department:create')
  if (denied) return denied

  const body = await req.json()
  const { name, parentId, sort = 0 } = body
  if (!name) return badRequest('Department name is required')

  // path 约定与 seed 同源：根 = '/'，子 = childPathPrefix(parent)（祖先 id 链）
  let path = '/'
  let level = 0
  if (parentId) {
    const parent = await prisma.department.findUnique({ where: { id: parentId } })
    if (!parent) return notFound('Parent department not found')
    path = childPathPrefix(parent)
    level = parent.level + 1
  }

  const dept = await prisma.department.create({ data: { name, parentId: parentId || null, path, level, sort } })
  await invalidateDeptScopeCache()
  return success(dept, 'Department created')
}
