import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound, forbidden } from '@/lib/api-response'

// FR-TASK-024 取消关联项目：主项目 owner / 任务创建人（company_head 覆盖）
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string; pid: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'task:edit')
  if (denied) return denied

  const task = await prisma.task.findUnique({
    where: { id: params.id },
    select: { id: true, creatorId: true, project: { select: { ownerId: true } } },
  })
  if (!task) return notFound('Task not found')

  const canManage =
    task.creatorId === user.id ||
    task.project.ownerId === user.id ||
    user.roles.includes('company_head')
  if (!canManage) return forbidden('Only project owner or task creator can unlink projects')

  const link = await prisma.taskProjectLink.findUnique({
    where: { taskId_projectId: { taskId: params.id, projectId: params.pid } },
  })
  if (!link) return notFound('Link not found')

  await prisma.taskProjectLink.delete({ where: { id: link.id } })
  return success(null, 'Project unlinked')
}
