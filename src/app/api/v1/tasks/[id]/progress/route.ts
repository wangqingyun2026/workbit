import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, badRequest, notFound, forbidden } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  let body: { hours?: number; note?: string }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }

  const hours = body.hours
  if (hours === undefined || hours === null) return badRequest('hours is required')
  if (typeof hours !== 'number' || hours <= 0) return badRequest('hours must be a positive number')

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true, assigneeId: true, actualHours: true },
  })
  if (!task) return notFound('Task not found')

  if (task.assigneeId !== user.id) {
    return forbidden('Only the task assignee can log progress')
  }

  const [progressLog] = await prisma.$transaction([
    prisma.taskProgressLog.create({
      data: {
        taskId: params.id,
        userId: user.id,
        hours,
        note: body.note || null,
      },
    }),
    prisma.task.update({
      where: { id: params.id },
      data: { actualHours: (task.actualHours || 0) + hours },
    }),
  ])

  return success(progressLog, 'Progress logged')
}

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

  const logs = await prisma.taskProgressLog.findMany({
    where: { taskId: params.id },
    include: {
      user: { select: { id: true, name: true, avatar: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return success(logs)
}
