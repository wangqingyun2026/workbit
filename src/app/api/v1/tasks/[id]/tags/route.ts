import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, badRequest, notFound } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'task:edit')
  if (denied) return denied

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true },
  })
  if (!task) return notFound('Task not found')

  let body: { tagIds?: string[] }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }

  const { tagIds } = body
  if (!Array.isArray(tagIds)) return badRequest('tagIds must be an array')

  await prisma.$transaction([
    prisma.taskTag.deleteMany({ where: { taskId: params.id } }),
    ...tagIds.map((tagId: string) =>
      prisma.taskTag.create({ data: { taskId: params.id, tagId } }),
    ),
  ])

  const result = await prisma.taskTag.findMany({
    where: { taskId: params.id },
    include: { tag: true },
  })

  return success(result, 'Tags updated')
}
