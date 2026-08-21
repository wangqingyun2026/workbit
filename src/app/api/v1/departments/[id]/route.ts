import { NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'
import { childPathPrefix, invalidateDeptScopeCache } from '@/lib/org-scope'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const dept = await prisma.department.findUnique({
    where: { id: params.id },
    include: {
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, _count: { select: { users: true } } } },
      users: {
        select: { id: true, name: true, email: true, position: true, avatar: true, status: true,
          userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
        },
        orderBy: { name: 'asc' },
      },
    },
  })
  if (!dept) return notFound('Department not found')

  return success({
    id: dept.id, name: dept.name, parentId: dept.parentId, parentName: dept.parent?.name,
    path: dept.path, level: dept.level, sort: dept.sort,
    children: dept.children.map(c => ({ id: c.id, name: c.name, userCount: c._count.users })),
    users: dept.users.map(u => ({
      id: u.id, name: u.name, email: u.email, position: u.position, avatar: u.avatar, status: u.status,
      userRoles: u.userRoles.map(ur => ({ role: ur.role })),
    })), createdAt: dept.createdAt,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'department:edit')
  if (denied) return denied

  const body = await req.json()
  const data: Prisma.DepartmentUncheckedUpdateInput = {}
  if (body.name !== undefined) data.name = body.name
  if (body.sort !== undefined) data.sort = body.sort

  if (body.parentId === undefined) {
    const dept = await prisma.department.update({ where: { id: params.id }, data })
    return success(dept, 'Department updated')
  }

  // ── 移动部门：换父 + 重算自身与全部后代的 path/level（path 约定与 seed 同源） ──
  const self = await prisma.department.findUnique({ where: { id: params.id } })
  if (!self) return notFound('Department not found')

  const newParentId: string | null = body.parentId || null
  if (newParentId === params.id) return badRequest('Department cannot be its own parent')

  let newPath = '/'
  let newLevel = 0
  const selfPrefix = childPathPrefix(self)
  if (newParentId) {
    const newParent = await prisma.department.findUnique({ where: { id: newParentId } })
    if (!newParent) return notFound('Parent department not found')
    // 环校验：新父不能位于本部门子树内
    if (newParent.path === selfPrefix || newParent.path.startsWith(selfPrefix + '/')) {
      return badRequest('Cannot move a department under its own descendant')
    }
    newPath = childPathPrefix(newParent)
    newLevel = newParent.level + 1
  }

  const descendants = await prisma.department.findMany({
    where: { OR: [{ path: selfPrefix }, { path: { startsWith: selfPrefix + '/' } }] },
    select: { id: true, path: true, level: true },
  })
  const newPrefix = childPathPrefix({ id: self.id, path: newPath })
  const levelDelta = newLevel - self.level

  await prisma.$transaction([
    prisma.department.update({
      where: { id: params.id },
      data: { ...data, parentId: newParentId, path: newPath, level: newLevel },
    }),
    ...descendants.map(d => prisma.department.update({
      where: { id: d.id },
      data: { path: newPrefix + d.path.slice(selfPrefix.length), level: d.level + levelDelta },
    })),
  ])
  await invalidateDeptScopeCache()

  const dept = await prisma.department.findUnique({ where: { id: params.id } })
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
  await invalidateDeptScopeCache()
  return success(null, 'Department deleted')
}
