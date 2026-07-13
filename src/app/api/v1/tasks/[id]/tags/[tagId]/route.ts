import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound } from '@/lib/api-response'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string; tagId: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'task:edit')
  if (denied) return denied

  const taskTag = await prisma.taskTag.findFirst({
    where: { taskId: params.id, tagId: params.tagId },
  })
  if (!taskTag) return notFound('Task tag not found')

  await prisma.taskTag.delete({ where: { id: taskTag.id } })

  return success(null, 'Tag removed from task')
}
