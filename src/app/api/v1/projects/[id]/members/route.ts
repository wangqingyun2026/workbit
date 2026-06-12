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
  const members = await prisma.projectMember.findMany({
    where: { projectId: params.id },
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
    orderBy: { joinedAt: 'asc' },
  })
  return success(members)
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const isManager = await prisma.projectMember.findFirst({
    where: {
      projectId: params.id,
      userId: user.id,
      role: { in: ['owner', 'manager'] },
    },
  })
  if (!isManager)
    return forbidden('Only owner/manager can manage members')
  const { userId, role = 'member' } = await req.json()
  if (!userId) return badRequest('userId is required')
  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: params.id, userId } },
  })
  if (existing) return badRequest('User is already a member')
  const member = await prisma.projectMember.create({
    data: { projectId: params.id, userId, role },
    include: { user: { select: { id: true, name: true } } },
  })
  return success(member, 'Member added')
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { userId } = await req.json()
  const isManager = await prisma.projectMember.findFirst({
    where: {
      projectId: params.id,
      userId: user.id,
      role: { in: ['owner', 'manager'] },
    },
  })
  if (!isManager)
    return forbidden('Only owner/manager can remove members')
  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId: params.id, userId } },
  })
  return success(null, 'Member removed')
}
