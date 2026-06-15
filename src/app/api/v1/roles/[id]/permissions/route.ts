import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'role:manage')
  if (denied) return denied

  const { permissionIds } = await req.json()
  if (!Array.isArray(permissionIds)) return badRequest('permissionIds must be an array')

  await prisma.rolePermission.deleteMany({ where: { roleId: params.id } })
  await prisma.rolePermission.createMany({ data: permissionIds.map((pid: string) => ({ roleId: params.id, permissionId: pid })) })
  return success(null, 'Role permissions updated')
}
