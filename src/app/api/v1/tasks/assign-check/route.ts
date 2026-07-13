import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const assigneeId = searchParams.get('assigneeId')
  const dueDate = searchParams.get('dueDate')
  const estimatedHours = parseFloat(searchParams.get('estimatedHours') || '0')

  if (!assigneeId) return badRequest('assigneeId 必填')

  const activeStatuses: TaskStatus[] = [
    TaskStatus.pending_approval, TaskStatus.unplanned, TaskStatus.pending,
    TaskStatus.in_progress, TaskStatus.in_review, TaskStatus.rejected, TaskStatus.paused,
  ]

  // 查询被指派人的在途任务
  const activeTasks = await prisma.task.findMany({
    where: {
      assigneeId,
      status: { in: activeStatuses },
    },
    select: {
      id: true,
      title: true,
      dueDate: true,
      estimatedHours: true,
      status: true,
    },
    orderBy: { dueDate: { sort: 'asc', nulls: 'last' } },
  })

  // 时间冲突检测：同时间段内已有任务
  const timeConflicts = dueDate
    ? activeTasks.filter((t: { dueDate: Date | null }) => t.dueDate?.toISOString().slice(0, 10) === dueDate.slice(0, 10))
    : []

  // 工作量饱和风险
  const totalEstimated = activeTasks.reduce((sum: number, t: { estimatedHours: number | null }) => sum + (t.estimatedHours || 0), 0)
  let workloadLevel: 'normal' | 'busy' | 'saturated'
  const risks: string[] = []

  if (totalEstimated + estimatedHours > 80) {
    workloadLevel = 'saturated'
    risks.push(`当前在途预估工时 ${totalEstimated}h + 新增 ${estimatedHours}h 超过 80h，工作量饱和`)
  } else if (totalEstimated + estimatedHours > 40) {
    workloadLevel = 'busy'
    risks.push(`当前在途预估工时 ${totalEstimated}h，新增后负载偏高`)
  } else {
    workloadLevel = 'normal'
  }

  if (timeConflicts.length > 0) {
    risks.push(`截止日 ${dueDate} 已有 ${timeConflicts.length} 个在途任务`)
  }

  return success({ timeConflicts, workloadLevel, risks })
}
