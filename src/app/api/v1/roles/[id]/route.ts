import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

/** 系统内置 5 角色（seed.ts 同源），权限体系依赖其存在，禁止删除 */
const BUILTIN_ROLES = ['company_head', 'system_admin', 'dept_leader', 'project_owner', 'member']

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'role:manage')
  if (denied) return denied

  const role = await prisma.role.findUnique({
    where: { id: params.id },
    include: { _count: { select: { userRoles: true } } },
  })
  if (!role) return notFound('Role not found')
  if (BUILTIN_ROLES.includes(role.code))
    return badRequest('内置角色不可删除')
  if (role._count.userRoles > 0)
    return badRequest('Cannot delete role with assigned users')

  // Clean up role permissions first
  await prisma.rolePermission.deleteMany({ where: { roleId: params.id } })
  await prisma.role.delete({ where: { id: params.id } })

  return success(null, 'Role deleted')
}
