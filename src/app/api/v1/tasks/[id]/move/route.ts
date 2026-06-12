import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { status, previousSortOrder, nextSortOrder } = await req.json()
  let sortOrder: number
  if (previousSortOrder === undefined && nextSortOrder === undefined) sortOrder = 1000
  else if (previousSortOrder === undefined) sortOrder = Number(nextSortOrder) / 2
  else if (nextSortOrder === undefined) sortOrder = Number(previousSortOrder) + 1000
  else sortOrder = (Number(previousSortOrder) + Number(nextSortOrder)) / 2

  const updated = await prisma.task.update({ where: { id: params.id }, data: { ...(status && { status }), sortOrder } })
  return success(updated, 'Task moved')
}
