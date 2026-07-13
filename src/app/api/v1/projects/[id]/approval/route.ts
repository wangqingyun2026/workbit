import { NextRequest } from 'next/server'
import { ProjectStatus, ReviewAction, NotificationType } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, forbidden, conflict, badRequest } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { action, comment } = await req.json()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: { approvals: { orderBy: { level: 'asc' } } },
  })
  if (!project) return notFound('Project not found')
  if (project.status !== ProjectStatus.pending_approval) return conflict('Project is not pending approval')

  // 运行时匹配当前级审批人（非权限码，PRD §FR-PROJ-013）
  if (project.currentApproverId !== user.id && !user.roles.includes('company_head'))
    return forbidden('You are not the current approver')

  const currentLevel = project.currentApprovalLevel ?? 0
  const currentStep = project.approvals.find((a) => a.level === currentLevel)
  if (!currentStep) return conflict('Approval step not found')

  if (action === 'reject') {
    if (!comment) return badRequest('Reject comment is required')
    await prisma.$transaction([
      prisma.projectApproval.update({
        where: { id: currentStep.id },
        data: { action: ReviewAction.reject, comment },
      }),
      prisma.project.update({
        where: { id: params.id },
        data: { status: ProjectStatus.rejected, currentApproverId: null, currentApprovalLevel: null },
      }),
    ])
    await prisma.notification.create({
      data: {
        userId: project.ownerId,
        type: NotificationType.project_approval_result,
        title: '项目被驳回',
        content: `项目「${project.name}」被驳回：${comment}`,
      },
    })
    return success(null, 'Project rejected')
  }

  // action === 'approve'
  await prisma.projectApproval.update({
    where: { id: currentStep.id },
    data: { action: ReviewAction.approve },
  })
  const nextStep = project.approvals.find((a) => a.level === currentLevel + 1)
  if (!nextStep) {
    // 末级通过 → 立项
    await prisma.project.update({
      where: { id: params.id },
      data: { status: ProjectStatus.active, currentApproverId: null, currentApprovalLevel: null },
    })
    await prisma.notification.create({
      data: {
        userId: project.ownerId,
        type: NotificationType.project_created,
        title: '项目已立项',
        content: `项目「${project.name}」审批通过，已立项`,
      },
    })
    return success(null, 'Project approved and activated')
  }

  // 推进下一级
  await prisma.project.update({
    where: { id: params.id },
    data: { currentApproverId: nextStep.approverId, currentApprovalLevel: nextStep.level },
  })
  await prisma.notification.create({
    data: {
      userId: nextStep.approverId,
      type: NotificationType.project_approval_request,
      title: '待审批项目',
      content: `项目「${project.name}」等待您的审批`,
    },
  })
  return success(null, 'Approved, advanced to next level')
}
