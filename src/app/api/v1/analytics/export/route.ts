import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { unauthorized } from '@/lib/api-response'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const tasks = await prisma.task.findMany({ where: { assigneeId: user.id }, include: { project: { select: { name: true } } }, orderBy: { createdAt: 'desc' } })
  const headers = 'ID,标题,状态,优先级,项目,预估工时,实际工时,创建时间,完成时间\n'
  const rows = tasks.map(t => `${t.id},"${t.title}",${t.status},${t.priority || ''},${t.project.name},${t.estimatedHours || ''},${t.actualHours || ''},${t.createdAt.toISOString()},${t.completedAt?.toISOString() || ''}`).join('\n')
  return new NextResponse(headers + rows, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="tasks-export-${new Date().toISOString().split('T')[0]}.csv"` } })
}
