import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, badRequest, notFound, forbidden } from '@/lib/api-response'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      members: { select: { userId: true } },
    },
  })
  if (!project) return notFound('Project not found')

  const isMember = project.members.some((m) => m.userId === user.id)
  if (!isMember) return forbidden('Only project members can view tags')

  const tags = await prisma.tag.findMany({
    where: { projectId: params.id },
    orderBy: { createdAt: 'asc' },
  })

  return success(tags)
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'project:edit')
  if (denied) return denied

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    select: { id: true, members: { select: { userId: true, role: true } } },
  })
  if (!project) return notFound('Project not found')

  const isOwner = project.members.some((m) => m.userId === user.id && m.role === 'owner')
  if (!isOwner) return forbidden('Only project owner can manage tags')

  let body: { name?: string; color?: string }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }

  const { name, color } = body
  if (!name || !name.trim()) return badRequest('Tag name is required')

  const tag = await prisma.tag.create({
    data: {
      projectId: params.id,
      name: name.trim(),
      color: color || null,
    },
  })

  return success(tag, 'Tag created')
}
