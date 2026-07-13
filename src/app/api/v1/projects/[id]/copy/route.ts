import { NextRequest } from 'next/server'
import { ProjectStatus, ReviewAction } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest, notFound, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      members: { select: { userId: true, role: true } },
      approvals: { orderBy: { createdAt: 'desc' } },
    },
  })
  if (!project) return notFound('Project not found')

  if (project.status !== ProjectStatus.rejected) {
    return badRequest('Only rejected projects can be copied')
  }

  if (project.creatorId !== user.id) {
    return forbidden('Only the project creator can copy')
  }

  // Find the last rejection approval comment
  const rejectionApproval = project.approvals.find((a) => a.action === ReviewAction.reject)
  const rejectionReason = rejectionApproval?.comment ?? null

  // Get member IDs excluding owner
  const memberIds = project.members
    .filter((m) => m.role !== 'owner')
    .map((m) => m.userId)

  return success({
    name: project.name,
    description: project.description,
    productLineId: project.productLineId,
    startDate: project.startDate?.toISOString() ?? null,
    endDate: project.endDate?.toISOString() ?? null,
    ownerId: project.ownerId,
    memberIds,
    rejectionReason,
  })
}
