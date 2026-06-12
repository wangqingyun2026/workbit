import { prisma } from './prisma'

export async function getUserWithPermissions(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userRoles: {
        include: { role: { include: { permissions: { include: { permission: true } } } } },
      },
    },
  })
  if (!user) return null
  const permissionCodes = new Set<string>()
  for (const ur of user.userRoles) {
    for (const rp of ur.role.permissions) {
      permissionCodes.add(rp.permission.code)
    }
  }
  return { user, permissions: Array.from(permissionCodes) }
}

export async function checkPermission(userId: string, permissionCode: string): Promise<boolean> {
  const result = await getUserWithPermissions(userId)
  if (!result) return false
  return result.permissions.includes(permissionCode) || result.user.userRoles.some((ur: { role: { code: string } }) => ur.role.code === 'system_admin')
}
