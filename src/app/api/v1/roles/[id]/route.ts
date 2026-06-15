import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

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
  if (role._count.userRoles > 0)
    return badRequest('Cannot delete role with assigned users')

  // Clean up role permissions first
  await prisma.rolePermission.deleteMany({ where: { roleId: params.id } })
  await prisma.role.delete({ where: { id: params.id } })

  return success(null, 'Role deleted')
}
