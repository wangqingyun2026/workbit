import { UserStatus } from '@prisma/client'
import { prisma } from './prisma'
import { redis } from './redis'

const DEPT_TTL = 60

/** A department's own id plus all descendant department ids, cached. */
async function getDescendantDeptIds(deptId: string, basePath: string): Promise<string[]> {
  const cacheKey = `dept:descendants:${deptId}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached) as string[]
  } catch {
    // redis unavailable -> fall through to DB
  }
  const descendants = await prisma.department.findMany({
    where: { OR: [{ id: deptId }, { path: { startsWith: basePath + '/' } }] },
    select: { id: true },
  })
  const ids = descendants.map((d: { id: string }) => d.id)
  try { await redis.set(cacheKey, JSON.stringify(ids), 'EX', DEPT_TTL) } catch { /* ignore cache write errors */ }
  return ids
}

export async function buildOrgScopeFilter(
  userId: string, userDepartmentId: string | null, userRoles: string[]
): Promise<Record<string, any>> {
  if (userRoles.includes('system_admin') || userRoles.includes('company_head')) return {}
  if (!userDepartmentId) return { assigneeId: userId }

  const userDept = await prisma.department.findUnique({ where: { id: userDepartmentId } })
  if (!userDept) return { assigneeId: userId }

  const deptIds = await getDescendantDeptIds(userDepartmentId, userDept.path)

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
  if (userRoles.includes('system_admin') || userRoles.includes('company_head')) return {}

  // Leaders see tasks assigned to members of their own + subordinate
  // departments, mirroring buildOrgScopeFilter above. Without this, a
  // dept/team leader could not see their subordinates' tasks in lists.
  const isLeader = userRoles.includes('dept_leader')
  let deptScope: Record<string, any> | null = null
  if (isLeader && userDepartmentId) {
    const userDept = await prisma.department.findUnique({ where: { id: userDepartmentId } })
    if (userDept) {
      const deptIds = await getDescendantDeptIds(userDepartmentId, userDept.path)
      deptScope = { assignee: { departmentId: { in: deptIds } } }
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
  if (assigner.userRoles.some((ur: { role: { code: string } }) => ur.role.code === 'company_head')) return true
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
        userRoles: { some: { role: { code: 'dept_leader' } } },
        status: UserStatus.active,
      },
    })
    if (leader) return leader.id
  }
  return null
}
