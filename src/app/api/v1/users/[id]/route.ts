import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()

  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })
  if (!user) return notFound('User not found')

  return success({
    id: user.id, name: user.name, email: user.email, phone: user.phone,
    departmentId: user.departmentId, department: user.department,
    position: user.position, status: user.status, avatar: user.avatar,
    roles: user.userRoles.map(ur => ur.role), createdAt: user.createdAt,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()
  const denied = await requirePermission(authUser.id, 'user:edit')
  if (denied) return denied

  const body = await req.json()
  const updateData: any = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.phone !== undefined) updateData.phone = body.phone
  if (body.position !== undefined) updateData.position = body.position
  if (body.departmentId !== undefined) updateData.departmentId = body.departmentId
  if (body.status !== undefined) updateData.status = body.status

  const updated = await prisma.user.update({ where: { id: params.id }, data: updateData })

  if (body.roleIds) {
    await prisma.userRole.deleteMany({ where: { userId: params.id } })
    await prisma.userRole.createMany({ data: body.roleIds.map((roleId: string) => ({ userId: params.id, roleId })) })
  }

  return success(updated, 'User updated')
}
