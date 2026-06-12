import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true } } } },
    },
  })

  return success({
    id: profile?.id, name: profile?.name, email: profile?.email,
    phone: profile?.phone, position: profile?.position,
    department: profile?.department,
    roles: profile?.userRoles.map(ur => ur.role),
    avatar: profile?.avatar, status: profile?.status,
  })
}
