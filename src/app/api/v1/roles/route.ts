import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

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

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin'))
    return forbidden('Only system admin can create roles')

  const { name, code } = await req.json()
  if (!name || !code) return badRequest('Role name and code are required')

  const existing = await prisma.role.findUnique({ where: { code } })
  if (existing) return badRequest('Role code already exists')

  const role = await prisma.role.create({ data: { name, code } })
  return success(role, 'Role created')
}
