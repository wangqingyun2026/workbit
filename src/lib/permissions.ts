import { NextResponse } from 'next/server'
import { prisma } from './prisma'
import { forbidden } from './api-response'
import { redis } from './redis'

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

const PERMS_TTL = 60

interface AuthCache { permissions: string[]; isSystemAdmin: boolean }

async function loadAuth(userId: string): Promise<AuthCache | null> {
  const result = await getUserWithPermissions(userId)
  if (!result) return null
  return {
    permissions: result.permissions,
    isSystemAdmin: result.user.userRoles.some((ur: { role: { code: string } }) => ur.role.code === 'system_admin'),
  }
}

/** Permission codes + system_admin flag, cached in Redis (short TTL). */
async function getCachedAuth(userId: string): Promise<AuthCache | null> {
  const cacheKey = `auth:${userId}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached) as AuthCache
  } catch {
    // redis unavailable -> fall through to DB
  }
  const auth = await loadAuth(userId)
  if (auth) {
    try { await redis.set(cacheKey, JSON.stringify(auth), 'EX', PERMS_TTL) } catch { /* ignore cache write errors */ }
  }
  return auth
}

export async function checkPermission(userId: string, permissionCode: string): Promise<boolean> {
  const auth = await getCachedAuth(userId)
  if (!auth) return false
  return auth.isSystemAdmin || auth.permissions.includes(permissionCode)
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
