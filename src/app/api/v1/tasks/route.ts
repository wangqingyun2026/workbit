import { NextRequest } from 'next/server'
import { TaskStatus, NotificationType, Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, paginated, unauthorized, badRequest, forbidden } from '@/lib/api-response'
import { buildTaskScopeFilter, canAssignTo, resolveReviewer } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const projectId = searchParams.get('projectId')
  const status = searchParams.get('status')
  const assigneeId = searchParams.get('assigneeId')
  const priority = searchParams.get('priority')
  const tagId = searchParams.get('tagId')
  const search = searchParams.get('search')
  const fields = searchParams.get('fields')

  const where: Record<string, unknown> = {}
  if (projectId) where.projectId = projectId
  if (status) where.status = status
  if (assigneeId) where.assigneeId = assigneeId
  if (priority) where.priority = priority
  if (tagId) where.taskTags = { some: { tagId } }
  if (search) where.OR = [{ title: { contains: search, mode: 'insensitive' } }, { description: { contains: search, mode: 'insensitive' } }]

  const scopeFilter = await buildTaskScopeFilter(user.id, user.departmentId, user.roles)
  if (Object.keys(scopeFilter).length > 0) where.AND = [scopeFilter]

  const select = fields === 'id,title,status,assigneeId,sortOrder'
    ? { id: true, title: true, status: true, assigneeId: true, sortOrder: true } satisfies Prisma.TaskSelect
    : {
        id: true, title: true, status: true, priority: true,
        assignee: { select: { id: true, name: true, avatar: true } },
        creator: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
        sortOrder: true, dueDate: true, estimatedHours: true,
        createdAt: true,
      }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({ where, select, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], skip: (page - 1) * pageSize, take: pageSize }),
    prisma.task.count({ where }),
  ])
  return paginated(tasks, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const body = await req.json()
  const { projectId, title, description, priority, assigneeId, dueDate, estimatedHours, parentTaskId } = body
  if (!projectId || !title) return badRequest('projectId and title are required')

  const member = await prisma.projectMember.findFirst({ where: { projectId, userId: user.id } })
  if (!member && !user.roles.includes('company_head')) return badRequest('You are not a member of this project')

  if (assigneeId) {
    const canAssign = await canAssignTo(user.id, assigneeId)
    if (!canAssign && !user.roles.includes('company_head')) return forbidden('Cannot assign to this user')
  }

  // Determine if creator is project owner → bypass approval
  const ownerMember = await prisma.projectMember.findFirst({
    where: { projectId, userId: user.id, role: { in: ['owner'] } },
  })
  const isProjectOwner = !!ownerMember || user.roles.includes('company_head')

  // Status calculation: non-owners go through pending_approval
  let status: TaskStatus
  if (isProjectOwner) {
    status = assigneeId ? TaskStatus.pending : TaskStatus.unplanned
  } else {
    status = TaskStatus.pending_approval
  }

  // Reviewer resolution
  let reviewerId: string | null = null
  if (isProjectOwner && assigneeId) {
    reviewerId = await resolveReviewer(projectId, assigneeId)
  } else if (!isProjectOwner) {
    // Non-owner creates task → project owner reviews
    const proj = await prisma.project.findUnique({ where: { id: projectId }, select: { ownerId: true } })
    reviewerId = proj?.ownerId ?? null
  }

  const lastTask = await prisma.task.findFirst({ where: { projectId, status: TaskStatus.unplanned }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true } })
  const sortOrder = (lastTask?.sortOrder || 0) + 1000

  const task = await prisma.task.create({
    data: {
      projectId, title, description, priority, assigneeId, creatorId: user.id,
      dueDate: dueDate ? new Date(dueDate) : null, estimatedHours, parentTaskId,
      sortOrder, status, reviewerId,
    },
    include: { assignee: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } },
  })

  // Notify reviewer when non-owner creates a task
  if (!isProjectOwner && reviewerId) {
    await prisma.notification.create({
      data: {
        userId: reviewerId,
        type: NotificationType.review_request,
        title: '任务待审核',
        content: `任务「${title}」等待您审核`,
      },
    })
  }

  return success(task, 'Task created')
}
