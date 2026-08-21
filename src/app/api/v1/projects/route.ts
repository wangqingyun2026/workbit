import { NextRequest } from 'next/server'
import { ProjectStatus, NotificationType, ReviewAction, UserStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { requirePermission } from '@/lib/permissions'
import { success, paginated, unauthorized, badRequest } from '@/lib/api-response'
import { generateApprovalChain } from '@/lib/project-approval'

export async function GET(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') || '1')
  const pageSize = Math.min(parseInt(searchParams.get('pageSize') || '20'), 100)
  const status = searchParams.get('status')
  const productLineId = searchParams.get('productLineId')
  const search = searchParams.get('search')

  const memberId = searchParams.get('memberId')

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  else where.status = { not: ProjectStatus.archived }
  if (productLineId) where.productLineId = productLineId
  if (memberId) where.members = { some: { userId: memberId } }
  if (search)
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ]

  const [projects, total] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        owner: { select: { id: true, name: true, avatar: true } },
        productLine: { select: { id: true, name: true } },
        _count: { select: { members: true, tasks: true } },
      },
    }),
    prisma.project.count({ where }),
  ])
  return paginated(projects, total, page, pageSize)
}

export async function POST(req: NextRequest) {
  const user = await getAuthUser()
  if (!user) return unauthorized()

  const denied = await requirePermission(user.id, 'project:create')
  if (denied) return denied

  let body: { name?: string; description?: string; productLineId?: string; startDate?: string; endDate?: string; ownerId?: string; memberIds?: string[] }
  try {
    body = await req.json()
  } catch {
    return badRequest('Invalid request body')
  }
  const { name, description, productLineId, startDate, endDate, ownerId, memberIds } = body
  if (!name) return badRequest('Project name is required')

  const leaderId = ownerId || user.id
  const leader = await prisma.user.findFirst({ where: { id: leaderId, status: UserStatus.active }, select: { id: true } })
  if (!leader) return badRequest('Invalid owner')

  // Resolve creator's department path for approval chain
  const creator = await prisma.user.findUnique({ where: { id: user.id }, include: { department: { select: { path: true } } } })
  const deptPath = creator?.department?.path ?? null
  const chain = await generateApprovalChain(user.id, deptPath, user.roles)
  // company_head 免审 → 空链；其他角色空链 → 阻断（审批链未配置，PRD §FR-PROJ-013）
  if (chain.length === 0 && !user.roles.includes('company_head'))
    return badRequest('无法生成审批链：你所属部门未配置部门负责人且无公司最高负责人，请联系管理员')
  const isExempt = user.roles.includes('company_head') && chain.length === 0

  try {
    const project = await prisma.project.create({
      data: {
        name,
        description,
        ownerId: leaderId,
        creatorId: user.id,
        productLineId: productLineId || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        status: isExempt ? ProjectStatus.active : ProjectStatus.pending_approval,
        currentApproverId: isExempt ? null : chain[0].approverId,
        currentApprovalLevel: isExempt ? null : chain[0].level,
        members: {
          create: [
            { userId: leaderId, role: 'owner' as const },
            ...(memberIds || []).map((uid: string) => ({ userId: uid, role: 'member' as const })),
          ],
        },
        approvals: isExempt ? undefined : {
          create: chain.map((s) => ({ approverId: s.approverId, level: s.level, action: ReviewAction.pending, comment: null })),
        },
      },
      include: {
        owner: { select: { id: true, name: true } },
        currentApprover: { select: { id: true, name: true } },
        approvals: { include: { approver: { select: { id: true, name: true } } }, orderBy: { level: 'asc' } },
      },
    })

    // 通知
    if (isExempt) {
      await prisma.notification.create({ data: { userId: leaderId, type: NotificationType.project_created, title: '项目已立项', content: `项目「${name}」已创建` } })
    } else {
      await prisma.notification.create({ data: { userId: chain[0].approverId, type: NotificationType.project_approval_request, title: '待审批项目', content: `项目「${name}」等待您的审批` } })
    }

    return success(project, isExempt ? 'Project created' : 'Project submitted for approval')
  } catch (e: unknown) {
    const err = e as Error
    return badRequest(err?.message || '创建失败')
  }
}
