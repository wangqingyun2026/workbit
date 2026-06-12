import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()
  const body = await req.json()
  const line = await prisma.productLine.update({
    where: { id: params.id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.sort !== undefined && { sort: body.sort }),
    },
  })
  return success(line, 'Product line updated')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  if (!user.roles.includes('system_admin')) return forbidden()
  const count = await prisma.project.count({
    where: { productLineId: params.id },
  })
  if (count > 0)
    return badRequest('Cannot delete product line with associated projects')
  await prisma.productLine.delete({ where: { id: params.id } })
  return success(null, 'Product line deleted')
}
