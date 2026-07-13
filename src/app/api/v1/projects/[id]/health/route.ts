import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, unauthorized, notFound } from '@/lib/api-response'

// FR-PROJ-015 项目健康度（F-PROJ-06，v4.7 入 v1.0）
// Response 契约（api-design §3.3）：{ progressRate, memberLoads[], riskLevel, overdueTasks[] }
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'project:view')
  if (denied) return denied

  const project = await prisma.project.findUnique({ where: { id: params.id }, select: { id: true } })
  if (!project) return notFound('Project not found')

  const tasks = await prisma.task.findMany({
    where: { projectId: params.id },
    select: {
      id: true,
      title: true,
      status: true,
      dueDate: true,
      estimatedHours: true,
      assigneeId: true,
      assignee: { select: { id: true, name: true } },
    },
  })

  // 完成率口径与 FR-ANALYTICS-001 一致：completed / (total - cancelled)
  const cancelled = tasks.filter((t) => t.status === TaskStatus.cancelled).length
  const completed = tasks.filter((t) => t.status === TaskStatus.completed).length
  const denominator = tasks.length - cancelled
  const progressRate = denominator > 0 ? Math.round((completed / denominator) * 100) / 100 : 0

  // 成员负载：在途任务（in_progress + paused）按负责人聚合
  const activeStatuses: TaskStatus[] = [TaskStatus.in_progress, TaskStatus.paused]
  const loadMap = new Map<string, { userId: string; name: string; inProgressTasks: number; estimatedHours: number }>()
  for (const t of tasks) {
    if (!t.assigneeId || !activeStatuses.includes(t.status)) continue
    const entry = loadMap.get(t.assigneeId) ?? {
      userId: t.assigneeId,
      name: t.assignee?.name ?? '',
      inProgressTasks: 0,
      estimatedHours: 0,
    }
    entry.inProgressTasks += 1
    entry.estimatedHours += t.estimatedHours ?? 0
    loadMap.set(t.assigneeId, entry)
  }

  // 逾期风险：paused 冻结不计逾期（FR-TASK-026）；终态不计
  const now = new Date()
  const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  const riskExcluded: TaskStatus[] = [TaskStatus.completed, TaskStatus.cancelled, TaskStatus.paused]
  const riskEligible = tasks.filter((t) => t.dueDate && !riskExcluded.includes(t.status))
  const overdueTasks = riskEligible
    .filter((t) => (t.dueDate as Date) < now)
    .map((t) => ({ id: t.id, title: t.title, status: t.status, dueDate: t.dueDate, assignee: t.assignee }))
  const approaching = riskEligible.some((t) => (t.dueDate as Date) >= now && (t.dueDate as Date) <= soon)

  const riskLevel: 'normal' | 'approaching' | 'overdue' =
    overdueTasks.length > 0 ? 'overdue' : approaching ? 'approaching' : 'normal'

  return success({
    progressRate,
    memberLoads: Array.from(loadMap.values()).sort((a, b) => b.estimatedHours - a.estimatedHours),
    riskLevel,
    overdueTasks,
  })
}
