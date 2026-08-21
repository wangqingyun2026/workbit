import { NextRequest } from 'next/server'
import { Prisma, TaskStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth-helpers'
import { success, unauthorized, notFound, badRequest } from '@/lib/api-response'
import { requirePermission } from '@/lib/permissions'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()

  const user = await prisma.user.findUnique({
    where: { id: params.id },
    include: {
      department: { select: { id: true, name: true } },
      userRoles: { include: { role: { select: { id: true, name: true, code: true, permissions: { include: { permission: true } } } } } },
      projectMembers: {
        include: { project: { select: { id: true, name: true } } },
        take: 10,
        orderBy: { project: { createdAt: 'desc' } },
      },
      _count: {
        select: {
          assignedTasks: true,
          taskCollaborations: true,
        },
      },
    },
  })
  if (!user) return notFound('User not found')

  // Count completed and overdue tasks
  const [completedTasks, overdueTasks] = await Promise.all([
    prisma.task.count({ where: { assigneeId: params.id, status: TaskStatus.completed } }),
    prisma.task.count({ where: { assigneeId: params.id, dueDate: { lt: new Date() }, status: { notIn: [TaskStatus.completed, TaskStatus.cancelled] } } }),
  ])

  // Recent logs
  const recentLogs = await prisma.operationLog.findMany({
    where: { userId: params.id },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, action: true, entityType: true, detail: true, createdAt: true },
  })

  return success({
    id: user.id, name: user.name, email: user.email, phone: user.phone,
    departmentId: user.departmentId, department: user.department,
    position: user.position, status: user.status, avatar: user.avatar,
    roles: user.userRoles.map(ur => ({
      id: ur.role.id, name: ur.role.name, code: ur.role.code,
      permissions: ur.role.permissions.map(rp => ({ id: rp.permission.id, code: rp.permission.code, name: rp.permission.name })),
    })),
    projects: user.projectMembers.map(pm => ({ id: pm.project.id, name: pm.project.name, role: pm.role })),
    recentLogs,
    _count: { ownedTasks: user._count.assignedTasks, collabTasks: user._count.taskCollaborations, completedTasks, overdueTasks },
    createdAt: user.createdAt,
  })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const authUser = await getAuthUser()
  if (!authUser) return unauthorized()
  const denied = await requirePermission(authUser.id, 'user:edit')
  if (denied) return denied

  const body = await req.json()
  const updateData: Prisma.UserUncheckedUpdateInput = {}
  if (body.name !== undefined) updateData.name = body.name
  if (body.phone !== undefined) updateData.phone = body.phone
  if (body.position !== undefined) updateData.position = body.position
  if (body.departmentId !== undefined) {
    // User.departmentId 为 NOT NULL：不接受置空
    if (!body.departmentId) return badRequest('departmentId is required')
    const dept = await prisma.department.findUnique({ where: { id: body.departmentId } })
    if (!dept) return badRequest('Department not found')
    updateData.departmentId = body.departmentId
  }
  if (body.status !== undefined) updateData.status = body.status

  // 角色全量替换与信息更新同事务，避免删完角色后中断留下无角色用户
  const [updated] = await prisma.$transaction([
    prisma.user.update({ where: { id: params.id }, data: updateData }),
    ...(body.roleIds
      ? [
          prisma.userRole.deleteMany({ where: { userId: params.id } }),
          prisma.userRole.createMany({ data: body.roleIds.map((roleId: string) => ({ userId: params.id, roleId })) }),
        ]
      : []),
  ])

  return success(updated, 'User updated')
}
