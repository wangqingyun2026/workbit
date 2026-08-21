import { NextRequest } from 'next/server'
import { ProjectStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound } from '@/lib/api-response'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      owner: { select: { id: true, name: true, avatar: true } },
      productLine: { select: { id: true, name: true } },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              avatar: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
      },
      reviewerConfigs: {
        include: {
          member: { select: { id: true, name: true } },
          reviewer: { select: { id: true, name: true } },
        },
      },
      currentApprover: { select: { id: true, name: true } },
      approvals: {
        include: { approver: { select: { id: true, name: true } } },
        orderBy: { level: 'asc' },
      },
      _count: { select: { tasks: true } },
    },
  })
  if (!project) return notFound('Project not found')
  return success(project)
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const project = await prisma.project.findUnique({ where: { id: params.id } })
  if (!project) return notFound('Project not found')

  const isOwner = await prisma.projectMember.findFirst({
    where: {
      projectId: params.id,
      userId: user.id,
      role: { in: ['owner'] },
    },
  })
  if (!isOwner && !user.roles.includes('company_head'))
    return forbidden('Only project owner can edit')

  const body = await req.json()
  const updateData: Record<string, unknown> = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.description !== undefined) updateData.description = body.description
  if (body.productLineId !== undefined)
    updateData.productLineId = body.productLineId || null
  if (body.startDate !== undefined)
    updateData.startDate = body.startDate ? new Date(body.startDate) : null
  if (body.endDate !== undefined)
    updateData.endDate = body.endDate ? new Date(body.endDate) : null

  const updated = await prisma.project.update({
    where: { id: params.id },
    data: updateData,
  })
  return success(updated, 'Project updated')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('company_head'))
    return forbidden('Only project owner can delete')
  await prisma.project.update({
    where: { id: params.id },
    data: { status: ProjectStatus.archived },
  })
  return success(null, 'Project archived')
}
