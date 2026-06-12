import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()
  const configs = await prisma.systemConfig.findMany()
  return success(configs)
}

export async function PUT(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()

  const { key, value } = await req.json()
  if (!key || value === undefined) return badRequest('key and value required')

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value, description: '' },
  })

  return success(null, 'Config updated')
}
