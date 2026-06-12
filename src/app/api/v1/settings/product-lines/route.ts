import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET() {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const lines = await prisma.productLine.findMany({
    orderBy: { sort: 'asc' },
    include: { _count: { select: { projects: true } } },
  })
  return success(lines)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin'))
    return forbidden('Only admin can manage product lines')
  const { name, description, sort = 0 } = await req.json()
  if (!name) return badRequest('Product line name is required')
  const line = await prisma.productLine.create({
    data: { name, description, sort },
  })
  return success(line, 'Product line created')
}
