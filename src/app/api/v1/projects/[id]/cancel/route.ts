import { NextRequest } from 'next/server'
import { ProjectStatus, TaskStatus, NotificationType } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, badRequest, notFound, forbidden } from '@/lib/api-response'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'project:archive')
  if (denied) return denied

  let body: { reason?: string }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }

  const { reason } = body
  if (!reason || !reason.trim()) return badRequest('Cancel reason is required')

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: { members: true },
  })
  if (!project) return notFound('Project not found')

  if (project.status === ProjectStatus.completed || project.status === ProjectStatus.cancelled) {
    return badRequest('Project is already completed or cancelled')
  }

  // Only owner can cancel
  const isOwner = project.members.some((m) => m.userId === user.id && m.role === 'owner')
  if (!isOwner) return forbidden('Only project owner can cancel')

  // Get non-terminal tasks to cancel
  const activeTasks = await prisma.task.findMany({
    where: {
      projectId: params.id,
      status: { notIn: [TaskStatus.completed, TaskStatus.cancelled] },
    },
    select: { id: true, status: true },
  })

  const taskIds = activeTasks.map((t) => t.id)
  const now = new Date()

  const [, cancelledProject] = await prisma.$transaction([
    // Cancel all non-terminal tasks
    ...(taskIds.length > 0
      ? [
          prisma.task.updateMany({
            where: { id: { in: taskIds } },
            data: {
              status: TaskStatus.cancelled,
              cancelReason: '项目已取消',
              cancelledAt: now,
            },
          }),
        ]
      : []),
    // Cancel the project
    prisma.project.update({
      where: { id: params.id },
      data: { status: ProjectStatus.cancelled },
    }),
    // Notify project members
    ...project.members.map((m) =>
      prisma.notification.create({
        data: {
          userId: m.userId,
          type: NotificationType.task_cancelled,
          title: '项目已取消',
          content: `项目「${project.name}」已被取消，原因：${reason.trim()}`,
        },
      }),
    ),
  ])

  return success(cancelledProject, 'Project cancelled')
}
