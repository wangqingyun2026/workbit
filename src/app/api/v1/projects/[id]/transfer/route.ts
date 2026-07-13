import { NextRequest } from 'next/server'
import { TaskStatus, ProjectStatus, NotificationType, UserStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, badRequest, conflict } from '@/lib/api-response'

// FR-PROJ-014 项目负责人转让：
// - 权限：仅当前项目负责人（company_head 全量权限码覆盖），dept_leader 无权
// - 同一事务：旧 owner→member / 新 owner→owner / Project.ownerId 变更 / 非终态任务 reviewerId 批量转移
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('company_head'))
    return forbidden('Only project owner can transfer')

  const { newOwnerId } = await req.json()
  if (!newOwnerId) return badRequest('New owner id is required')
  if (newOwnerId === user.id) return badRequest('New owner must be different from current owner')

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, ownerId: true, status: true },
  })
  if (!project) return notFound('Project not found')
  if (project.status === ProjectStatus.archived) return conflict('Cannot transfer archived project')

  const oldOwnerId = project.ownerId

  // 新 owner 必须是项目成员且 active
  const newOwnerMember = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: newOwnerId },
    include: { user: { select: { id: true, name: true, status: true } } },
  })
  if (!newOwnerMember) return badRequest('New owner must be a project member')
  if (newOwnerMember.user.status !== UserStatus.active) return badRequest('New owner is not active')

  const oldOwnerMember = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: oldOwnerId, role: 'owner' },
  })
  if (!oldOwnerMember) return conflict('Old owner member record not found')

  await prisma.$transaction([
    prisma.projectMember.update({
      where: { id: oldOwnerMember.id },
      data: { role: 'member' },
    }),
    prisma.projectMember.update({
      where: { id: newOwnerMember.id },
      data: { role: 'owner' },
    }),
    prisma.project.update({
      where: { id: params.id },
      data: { ownerId: newOwnerId },
    }),
    // 非终态任务的 reviewerId 由旧 owner 批量转移至新 owner
    prisma.task.updateMany({
      where: {
        projectId: params.id,
        reviewerId: oldOwnerId,
        status: { notIn: [TaskStatus.completed, TaskStatus.cancelled, TaskStatus.rejected] },
      },
      data: { reviewerId: newOwnerId },
    }),
  ])

  await prisma.notification.create({
    data: {
      userId: newOwnerId,
      type: NotificationType.project_member_added,
      title: '项目已转让给你',
      content: `项目「${project.name}」负责人已转让给你`,
    },
  })

  return success(null, 'Project transferred')
}
