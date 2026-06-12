import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest, notFound } from '@/lib/api-response'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin'))
    return forbidden('Only system admin can delete roles')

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
