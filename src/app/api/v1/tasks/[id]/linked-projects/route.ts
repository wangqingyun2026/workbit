import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, badRequest, notFound, forbidden } from '@/lib/api-response'

// FR-TASK-024 任务多项目关联（F-TASK-07，v4.7 入 v1.0）：主项目 + 关联项目只读可见
// 权限（api-design §4.4）：写 = 主项目 owner / 任务创建人（company_head 覆盖）；读 = task:view

async function loadTask(taskId: string) {
  return prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      projectId: true,
      creatorId: true,
      project: { select: { ownerId: true } },
    },
  })
}

function canManage(task: NonNullable<Awaited<ReturnType<typeof loadTask>>>, user: { id: string; roles: string[] }) {
  return (
    task.creatorId === user.id ||
    task.project.ownerId === user.id ||
    user.roles.includes('company_head')
  )
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'task:view')
  if (denied) return denied

  const task = await loadTask(params.id)
  if (!task) return notFound('Task not found')

  const links = await prisma.taskProjectLink.findMany({
    where: { taskId: params.id },
    include: { project: { select: { id: true, name: true, status: true, ownerId: true } } },
    orderBy: { createdAt: 'asc' },
  })

  return success(links)
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'task:edit')
  if (denied) return denied

  let body: { projectIds?: string[] }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }
  const projectIds = (body.projectIds ?? []).filter(Boolean)
  if (projectIds.length === 0) return badRequest('projectIds is required')

  const task = await loadTask(params.id)
  if (!task) return notFound('Task not found')
  if (!canManage(task, user)) return forbidden('Only project owner or task creator can link projects')

  // 主项目不可重复关联
  const targets = projectIds.filter((pid) => pid !== task.projectId)
  if (targets.length === 0) return badRequest('Cannot link the main project')

  const existing = await prisma.project.findMany({
    where: { id: { in: targets } },
    select: { id: true },
  })
  if (existing.length !== targets.length) return badRequest('Some projects do not exist')

  await prisma.taskProjectLink.createMany({
    data: targets.map((pid) => ({ taskId: params.id, projectId: pid })),
    skipDuplicates: true,
  })

  const links = await prisma.taskProjectLink.findMany({
    where: { taskId: params.id },
    include: { project: { select: { id: true, name: true, status: true } } },
    orderBy: { createdAt: 'asc' },
  })
  return success(links, 'Projects linked')
}
