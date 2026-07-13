import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, badRequest, unauthorized } from '@/lib/api-response'

/**
 * GET /api/v1/profile
 * 获取当前用户个人资料（FR-SYS-013）
 */
export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      position: true,
      avatar: true,
      status: true,
      department: { select: { id: true, name: true } },
      userRoles: { select: { role: { select: { id: true, name: true, code: true } } } },
      createdAt: true,
    },
  })

  if (!profile) return unauthorized()

  return success({
    ...profile,
    roles: profile.userRoles.map((ur) => ur.role),
    userRoles: undefined,
  })
}

/**
 * PUT /api/v1/profile
 * 更新个人资料（FR-SYS-014）
 * 仅可修改 name/phone/position/avatar，不可改 email/department
 */
export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const body = await req.json()
  const { name, phone, position, avatar } = body

  if (name !== undefined && !name.trim()) {
    return badRequest('姓名不能为空')
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      ...(name !== undefined && { name: name.trim() }),
      ...(phone !== undefined && { phone }),
      ...(position !== undefined && { position }),
      ...(avatar !== undefined && { avatar }),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      position: true,
      avatar: true,
      status: true,
      department: { select: { id: true, name: true } },
    },
  })

  return success(updated)
}
