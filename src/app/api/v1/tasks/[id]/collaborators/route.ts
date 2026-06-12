import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const collaborators = await prisma.taskCollaborator.findMany({ where: { taskId: params.id }, include: { user: { select: { id: true, name: true, email: true, avatar: true } } } })
  return success(collaborators)
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { userId } = await req.json()
  if (!userId) return badRequest('userId is required')
  const existing = await prisma.taskCollaborator.findUnique({ where: { taskId_userId: { taskId: params.id, userId } } })
  if (existing) return badRequest('User is already a collaborator')
  const collaborator = await prisma.taskCollaborator.create({ data: { taskId: params.id, userId }, include: { user: { select: { id: true, name: true } } } })
  return success(collaborator, 'Collaborator added')
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { userId } = await req.json()
  await prisma.taskCollaborator.delete({ where: { taskId_userId: { taskId: params.id, userId } } })
  return success(null, 'Collaborator removed')
}
