import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, badRequest } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const configs = await prisma.projectReviewerConfig.findMany({
    where: { projectId: params.id },
    include: {
      member: { select: { id: true, name: true } },
      reviewer: { select: { id: true, name: true } },
    },
  })
  return success(configs)
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('company_head'))
    return forbidden('Only project owner can configure reviewers')
  const { memberId, reviewerId } = await req.json()
  if (!memberId || !reviewerId)
    return badRequest('memberId and reviewerId are required')
  const config = await prisma.projectReviewerConfig.upsert({
    where: {
      projectId_memberId: { projectId: params.id, memberId },
    },
    update: { reviewerId },
    create: { projectId: params.id, memberId, reviewerId },
  })
  return success(config, 'Reviewer config saved')
}
