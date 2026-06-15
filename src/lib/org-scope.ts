import { prisma } from './prisma'

export async function buildOrgScopeFilter(
  userId: string, userDepartmentId: string | null, userRoles: string[]
): Promise<Record<string, any>> {
  if (userRoles.includes('system_admin')) return {}
  if (!userDepartmentId) return { assigneeId: userId }

  const userDept = await prisma.department.findUnique({ where: { id: userDepartmentId } })
  if (!userDept) return { assigneeId: userId }

  const descendants = await prisma.department.findMany({
    where: { OR: [{ id: userDepartmentId }, { path: { startsWith: userDept.path + '/' } }] },
    select: { id: true },
  })
  const deptIds = descendants.map((d: { id: string }) => d.id)

  return {
    OR: [
      { departmentId: { in: deptIds } },
      { assigneeId: userId },
      { creatorId: userId },
    ],
  }
}

export async function buildTaskScopeFilter(
  userId: string, userDepartmentId: string | null, userRoles: string[]
): Promise<Record<string, any>> {
  if (userRoles.includes('system_admin')) return {}

  // Leaders see tasks assigned to members of their own + subordinate
  // departments, mirroring buildOrgScopeFilter above. Without this, a
  // dept/team leader could not see their subordinates' tasks in lists.
  const isLeader = userRoles.includes('dept_leader') || userRoles.includes('team_leader')
  let deptScope: Record<string, any> | null = null
  if (isLeader && userDepartmentId) {
    const userDept = await prisma.department.findUnique({ where: { id: userDepartmentId } })
    if (userDept) {
      const descendants = await prisma.department.findMany({
        where: { OR: [{ id: userDepartmentId }, { path: { startsWith: userDept.path + '/' } }] },
        select: { id: true },
      })
      deptScope = { assignee: { departmentId: { in: descendants.map((d: { id: string }) => d.id) } } }
    }
  }

  return {
    OR: [
      { assigneeId: userId },
      { creatorId: userId },
      { collaborators: { some: { userId } } },
      ...(deptScope ? [deptScope] : []),
    ],
  }
}

export async function canAssignTo(assignerId: string, targetUserId: string): Promise<boolean> {
  const [assigner, target] = await Promise.all([
    prisma.user.findUnique({ where: { id: assignerId }, include: { department: true, userRoles: { include: { role: true } } } }),
    prisma.user.findUnique({ where: { id: targetUserId }, include: { department: true } }),
  ])
  if (!assigner || !target) return false
  if (assigner.userRoles.some((ur: { role: { code: string } }) => ur.role.code === 'system_admin')) return true
  if (!assigner.department || !target.department) return false
  return target.department.path.startsWith(assigner.department.path)
}

export async function resolveReviewer(projectId: string, assigneeId: string): Promise<string | null> {
  const override = await prisma.projectReviewerConfig.findUnique({
    where: { projectId_memberId: { projectId, memberId: assigneeId } },
    select: { reviewerId: true },
  })
  if (override) return override.reviewerId

  const assignee = await prisma.user.findUnique({ where: { id: assigneeId }, include: { department: true } })
  if (!assignee?.department) return null

  const pathParts = assignee.department.path.split('/').filter(Boolean)
  for (let i = pathParts.length - 1; i >= 0; i--) {
    const deptId = pathParts[i]
    const leader = await prisma.user.findFirst({
      where: {
        departmentId: deptId,
        userRoles: { some: { role: { code: { in: ['dept_leader', 'team_leader'] } } } },
        status: 'active',
      },
    })
    if (leader) return leader.id
  }
  return null
}
