import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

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
  const denied = await requirePermission(user.id, 'system:config')
  if (denied) return denied
  const { name, description, sort = 0 } = await req.json()
  if (!name) return badRequest('Product line name is required')
  const line = await prisma.productLine.create({
    data: { name, description, sort },
  })
  return success(line, 'Product line created')
}
