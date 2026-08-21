import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'role:manage')
  if (denied) return denied

  const role = await prisma.role.findUnique({ where: { id: params.id } })
  if (!role) return notFound('Role not found')
  // company_head 是超管锚点：持全部权限码是系统不变量，不允许改动
  if (role.code === 'company_head') return badRequest('company_head 默认持全部权限，不可修改')

  const { permissionIds } = await req.json()
  if (!Array.isArray(permissionIds)) return badRequest('permissionIds must be an array')

  // 全量替换走事务，避免删完后写入失败留下空权限角色
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId: params.id } }),
    prisma.rolePermission.createMany({ data: permissionIds.map((pid: string) => ({ roleId: params.id, permissionId: pid })) }),
  ])
  return success(null, 'Role permissions updated')
}
