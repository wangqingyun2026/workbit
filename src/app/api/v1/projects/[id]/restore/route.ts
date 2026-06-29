import { NextRequest } from 'next/server'
import { ProjectStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, forbidden, notFound, badRequest } from '@/lib/api-response'

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const project = await prisma.project.findUnique({ where: { id: params.id } })
  if (!project) return notFound('Project not found')
  if (project.status !== ProjectStatus.archived)
    return badRequest('Project is not archived')
  const isOwner = await prisma.projectMember.findFirst({
    where: { projectId: params.id, userId: user.id, role: 'owner' },
  })
  if (!isOwner && !user.roles.includes('company_head'))
    return forbidden('Only project owner can restore')
  await prisma.project.update({
    where: { id: params.id },
    data: { status: ProjectStatus.active },
  })
  return success(null, 'Project restored')
}
