import { NextRequest } from 'next/server'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { unauthorized } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

// FR-SYS-007 日志导出（api-design v1.2）：csv 流式下载，筛选同 GET /logs，上限 5000 行
const EXPORT_LIMIT = 5000

function csvCell(v: string): string {
  return `"${v.replace(/"/g, '""')}"`
}

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()
  const denied = await requirePermission(user.id, 'logs:view')
  if (denied) return denied

  const { searchParams } = new URL(req.url)
  const where: Prisma.OperationLogWhereInput = {}
  const userId = searchParams.get('userId')
  if (userId) where.userId = userId
  const entityType = searchParams.get('entityType')
  if (entityType) where.entityType = entityType
  const entityId = searchParams.get('entityId')
  if (entityId) where.entityId = entityId
  const action = searchParams.get('action')
  if (action) where.action = action
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')
  if (startDate || endDate) {
    where.createdAt = {
      ...(startDate ? { gte: new Date(startDate) } : {}),
      ...(endDate ? { lte: new Date(endDate) } : {}),
    }
  }

  const logs = await prisma.operationLog.findMany({
    where,
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: EXPORT_LIMIT,
  })

  const header = ['时间', '操作人', '邮箱', '动作', '实体类型', '实体ID', '详情']
  const rows = logs.map((l) =>
    [
      l.createdAt.toISOString(),
      l.user?.name ?? '',
      l.user?.email ?? '',
      l.action,
      l.entityType,
      l.entityId,
      JSON.stringify(l.detail ?? {}),
    ]
      .map(csvCell)
      .join(','),
  )
  // BOM 前缀保证 Excel 正确识别 UTF-8 中文
  const csv = '﻿' + [header.map(csvCell).join(','), ...rows].join('\r\n')

  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="workbit-logs-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  })
}
