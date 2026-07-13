import { NextRequest } from 'next/server'
import { ProjectStatus, TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized } from '@/lib/api-response'

// FR-DASH-004 我发起的审批追踪：项目立项（三级审批链进度）+ 任务审核
export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') // 'project' | 'task' | undefined
  // 发起时间范围筛选（api-design v1.2）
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
    type !== 'task'
      ? prisma.project.findMany({
          where: {
            creatorId: user.id,
            status: { in: [ProjectStatus.pending_approval, ProjectStatus.rejected] },
            ...createdRange,
          },
          include: {
            owner: { select: { id: true, name: true } },
            currentApprover: { select: { id: true, name: true } },
            approvals: {
              include: { approver: { select: { id: true, name: true } } },
              orderBy: { level: 'asc' },
            },
            productLine: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        })
      : Promise.resolve([]),
    type !== 'project'
      ? prisma.task.findMany({
          where: {
            creatorId: user.id,
            status: { in: [TaskStatus.in_review, TaskStatus.rejected, TaskStatus.pending_approval] },
            ...createdRange,
          },
          select: {
            id: true,
            title: true,
            priority: true,
            status: true,
            createdAt: true,
            reviewer: { select: { id: true, name: true } },
            project: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        })
      : Promise.resolve([]),
  ])

  return success({ projects, tasks })
}
