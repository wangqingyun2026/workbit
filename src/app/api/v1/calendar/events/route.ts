import { NextRequest } from 'next/server'
import { TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, badRequest } from '@/lib/api-response'
import { buildTaskScopeFilter } from '@/lib/org-scope'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const { searchParams } = new URL(req.url)
  const start = searchParams.get('start'); const end = searchParams.get('end')
  if (!start || !end) return badRequest('start and end query params required (ISO dates)')

  const where: Record<string, unknown> = { dueDate: { gte: new Date(start), lte: new Date(end) }, status: { notIn: [TaskStatus.cancelled] } }
  const scopeFilter = await buildTaskScopeFilter(user.id, user.departmentId, user.roles)
  if (Object.keys(scopeFilter).length > 0) where.AND = [scopeFilter]

  const tasks = await prisma.task.findMany({
    where, orderBy: { dueDate: 'asc' },
    select: { id: true, title: true, status: true, priority: true, dueDate: true, assignee: { select: { id: true, name: true } }, project: { select: { id: true, name: true } } },
  })
  return success(tasks.map(t => ({ id: t.id, title: t.title, status: t.status, priority: t.priority, date: t.dueDate, assignee: t.assignee, project: t.project })))
}
