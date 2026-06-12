import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const permissions = await prisma.permission.findMany({ orderBy: { code: 'asc' } })
  return success(permissions)
}
