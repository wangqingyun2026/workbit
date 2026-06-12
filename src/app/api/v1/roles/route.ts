import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const roles = await prisma.role.findMany({
    include: {
      permissions: { include: { permission: true } },
      _count: { select: { userRoles: true } },
    },
    orderBy: { name: 'asc' },
  })

  return success(roles.map(r => ({
    id: r.id, name: r.name, code: r.code,
    permissions: r.permissions.map(rp => ({ id: rp.permission.id, code: rp.permission.code, name: rp.permission.name })),
    userCount: r._count.userRoles,
  })))
}
