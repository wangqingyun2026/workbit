import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict, forbidden, badRequest } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { actualHours } = await req.json()
  if (actualHours === undefined) return badRequest('actualHours is required')
  const task = await prisma.task.findUnique({ where: { id: params.id } })
  if (!task) return notFound('Task not found')
  if (task.assigneeId !== user.id) return forbidden('Only the assignee can submit this task')
  if (task.status !== TaskStatus.in_progress) return conflict('Task is not in progress')
  const updated = await prisma.task.update({ where: { id: params.id, status: TaskStatus.in_progress }, data: { status: TaskStatus.in_review, actualHours } })
  return success(updated, 'Task submitted for review')
}
