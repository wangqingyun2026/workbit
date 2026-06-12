import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden('Only system admin can manage roles')

  const { permissionIds } = await req.json()
  if (!Array.isArray(permissionIds)) return badRequest('permissionIds must be an array')

  await prisma.rolePermission.deleteMany({ where: { roleId: params.id } })
  await prisma.rolePermission.createMany({ data: permissionIds.map((pid: string) => ({ roleId: params.id, permissionId: pid })) })
  return success(null, 'Role permissions updated')
}
