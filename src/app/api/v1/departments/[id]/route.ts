import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const dept = await prisma.department.findUnique({
    where: { id: params.id },
    include: {
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, _count: { select: { users: true } } } },
      users: { select: { id: true, name: true, email: true, position: true, avatar: true, status: true }, orderBy: { name: 'asc' } },
    },
  })
  if (!dept) return notFound('Department not found')

  return success({
    id: dept.id, name: dept.name, parentId: dept.parentId, parentName: dept.parent?.name,
    path: dept.path, level: dept.level, sort: dept.sort,
    children: dept.children.map(c => ({ id: c.id, name: c.name, userCount: c._count.users })),
    users: dept.users, createdAt: dept.createdAt,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'department:edit')
  if (denied) return denied

  const body = await req.json()
  const dept = await prisma.department.update({
    where: { id: params.id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.sort !== undefined && { sort: body.sort }),
    },
  })
  return success(dept, 'Department updated')
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'department:delete')
  if (denied) return denied

  const [childCount, userCount] = await Promise.all([
    prisma.department.count({ where: { parentId: params.id } }),
    prisma.user.count({ where: { departmentId: params.id } }),
  ])
  if (childCount > 0) return badRequest('Cannot delete department with child departments')
  if (userCount > 0) return badRequest('Cannot delete department with active users')

  await prisma.department.delete({ where: { id: params.id } })
  return success(null, 'Department deleted')
}
