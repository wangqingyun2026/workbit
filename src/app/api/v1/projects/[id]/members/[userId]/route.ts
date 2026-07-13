import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound, forbidden } from '@/lib/api-response'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string; userId: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'project:edit')
  if (denied) return denied

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    select: { id: true, members: { select: { userId: true, role: true } } },
  })
  if (!project) return notFound('Project not found')

  // Only owner can remove members
  const isOwner = project.members.some((m) => m.userId === user.id && m.role === 'owner')
  if (!isOwner) return forbidden('Only project owner can remove members')

  const member = project.members.find((m) => m.userId === params.userId)
  if (!member) return notFound('User is not a project member')

  if (member.role === 'owner') {
    return forbidden('Cannot remove the project owner')
  }

  await prisma.projectMember.deleteMany({
    where: { projectId: params.id, userId: params.userId },
  })

  return success(null, 'Member removed from project')
}
