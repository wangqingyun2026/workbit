import { NextResponse } from 'next/server'
import { prisma } from './prisma'
import { forbidden } from './api-response'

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

/**
 * Enforce fine-grained RBAC on a write/admin endpoint.
 * Returns null when allowed, or a 403 NextResponse when denied.
 * system_admin short-circuits to allow (see checkPermission).
 */
export async function requirePermission(
  userId: string,
  permissionCode: string,
): Promise<NextResponse | null> {
  const ok = await checkPermission(userId, permissionCode)
  return ok ? null : forbidden(`Missing permission: ${permissionCode}`)
}
