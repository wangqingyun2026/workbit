import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'system:config')
  if (denied) return denied
  const configs = await prisma.systemConfig.findMany()
  return success(configs)
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'system:config')
  if (denied) return denied

  const { key, value } = await req.json()
  if (!key || value === undefined) return badRequest('key and value required')

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value, description: '' },
  })

  return success(null, 'Config updated')
}
