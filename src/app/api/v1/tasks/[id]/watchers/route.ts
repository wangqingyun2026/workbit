import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound } from '@/lib/api-response'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'task:view')
  if (denied) return denied

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true },
  })
  if (!task) return notFound('Task not found')

  const watchers = await prisma.taskWatcher.findMany({
    where: { taskId: params.id },
    include: {
      user: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { createdAt: 'asc' },
  })

  return success(watchers)
}
