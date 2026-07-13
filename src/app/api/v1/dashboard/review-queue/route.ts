import { NextRequest } from 'next/server'
import { ProjectStatus, TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { paginated, unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const type = searchParams.get('type') // 'project' | 'task' | undefined
  // 审批中心高级筛选（api-design v1.2）：发起人 + 提交时间范围
  const initiatorId = searchParams.get('initiatorId')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')
  const createdRange =
    startDate || endDate
      ? {
          createdAt: {
            ...(startDate ? { gte: new Date(startDate) } : {}),
            ...(endDate ? { lte: new Date(endDate) } : {}),
          },
        }
      : {}

  const [projects, tasks] = await Promise.all([
    prisma.project.findMany({
      where: {
        currentApproverId: user.id,
        status: ProjectStatus.pending_approval,
        ...(initiatorId ? { creatorId: initiatorId } : {}),
        ...createdRange,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        currentApprovalLevel: true,
        owner: { select: { id: true, name: true } },
        productLine: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.task.findMany({
      where: {
        reviewerId: user.id,
        status: { in: [TaskStatus.pending_approval, TaskStatus.in_review] },
        ...(initiatorId ? { creatorId: initiatorId } : {}),
        ...createdRange,
      },
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        createdAt: true,
        assignee: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  const projectItems = projects.map((p) => ({
    type: 'project' as const,
    id: p.id,
    title: p.name,
    createdAt: p.createdAt,
    meta: p,
  }))
  const taskItems = tasks.map((t) => ({
    type: 'task' as const,
    id: t.id,
    title: t.title,
    createdAt: t.createdAt,
    meta: t,
  }))

  let all = [...projectItems, ...taskItems].sort(
    (a, b) => +new Date(b.createdAt) - +new Date(a.createdAt),
  )
  if (type === 'project') all = projectItems
  if (type === 'task') all = taskItems

  const total = all.length
  const items = all.slice((page - 1) * pageSize, page * pageSize)
  return paginated(items, total, page, pageSize)
}
