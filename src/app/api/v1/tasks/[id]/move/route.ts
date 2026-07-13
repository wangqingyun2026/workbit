import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, conflict } from '@/lib/api-response'
import { canTransition } from '@/lib/task-machine'

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { status, previousSortOrder, nextSortOrder } = await req.json()

  const task = await prisma.task.findUnique({ where: { id: params.id }, select: { status: true } })
  if (!task) return notFound('Task not found')

  // 拖拽跨列即状态流转，必须命中状态机（PRD §FR-TASK-015）
  if (status && status !== task.status) {
    if (!canTransition(task.status, status as TaskStatus)) {
      return conflict(`Cannot move task from ${task.status} to ${status}`)
    }
  }

  let sortOrder: number
  if (previousSortOrder === undefined && nextSortOrder === undefined) sortOrder = 1000
  else if (previousSortOrder === undefined) sortOrder = Number(nextSortOrder) / 2
  else if (nextSortOrder === undefined) sortOrder = Number(previousSortOrder) + 1000
  else sortOrder = (Number(previousSortOrder) + Number(nextSortOrder)) / 2

  const updated = await prisma.task.update({ where: { id: params.id }, data: { ...(status && { status }), sortOrder } })
  return success(updated, 'Task moved')
}
