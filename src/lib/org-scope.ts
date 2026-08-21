import { UserStatus } from '@prisma/client'
import { prisma } from './prisma'
import { redis } from './redis'

const DEPT_TTL = 60

/**
 * 部门 path 约定（seed 同源）：path = 祖先 id 链，根 = '/'，子 = '/{rootId}'，孙 = '/{rootId}/{parentId}'。
 * 某部门 X 的直接子部门 path === childPathPrefix(X)；更深后代 path 以 childPathPrefix(X) + '/' 开头。
 * 不能用 X.path 自身做前缀——兄弟部门 path 相同，会把兄弟子树误判进来。
 */
export function childPathPrefix(dept: { id: string; path: string }): string {
  return dept.path === '/' ? `/${dept.id}` : `${dept.path}/${dept.id}`
}

/** A department's own id plus all descendant department ids, cached. */
async function getDescendantDeptIds(deptId: string, basePath: string): Promise<string[]> {
  const cacheKey = `dept:descendants:${deptId}`
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return JSON.parse(cached) as string[]
  } catch {
    // redis unavailable -> fall through to DB
  }
  const prefix = childPathPrefix({ id: deptId, path: basePath })
  const descendants = await prisma.department.findMany({
    where: { OR: [{ id: deptId }, { path: prefix }, { path: { startsWith: prefix + '/' } }] },
    select: { id: true },
  })
  const ids = descendants.map((d: { id: string }) => d.id)
  try { await redis.set(cacheKey, JSON.stringify(ids), 'EX', DEPT_TTL) } catch { /* ignore cache write errors */ }
  return ids
}

/** 部门结构变更（新建/删除/移动）后调用，清掉子树缓存，避免 60s 窗口内的旧范围 */
export async function invalidateDeptScopeCache(): Promise<void> {
  try {
    const keys = await redis.keys('dept:descendants:*')
    if (keys.length) await redis.del(...keys)
  } catch { /* redis 不可用时靠 TTL 自然过期 */ }
}

export async function buildOrgScopeFilter(
  userId: string, userDepartmentId: string | null, userRoles: string[]
): Promise<Record<string, unknown>> {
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
): Promise<Record<string, unknown>> {
  if (userRoles.includes('system_admin') || userRoles.includes('company_head')) return {}

  // Leaders see tasks assigned to members of their own + subordinate
  // departments, mirroring buildOrgScopeFilter above. Without this, a
  // dept/team leader could not see their subordinates' tasks in lists.
  const isLeader = userRoles.includes('dept_leader')
  let deptScope: Record<string, unknown> | null = null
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
  // 同部门，或目标在指派人部门的子树内（不能拿 assigner.path 当前缀——兄弟部门 path 相同会误放行）
  if (target.departmentId === assigner.departmentId) return true
  const prefix = childPathPrefix(assigner.department)
  return target.department.path === prefix || target.department.path.startsWith(prefix + '/')
}

/**
 * 审核人解析（PRD §4.2 / FR-PROJ-011~012）：
 * v1.1 项目级代审人覆盖优先（代审人离职/停用自动回退）→ v1.0 默认项目负责人终审。
 * 项目负责人是所有审核事项终审人，无论创建人/负责人职级高低。
 */
export async function resolveReviewer(projectId: string, assigneeId: string): Promise<string | null> {
  const override = await prisma.projectReviewerConfig.findUnique({
    where: { projectId_memberId: { projectId, memberId: assigneeId } },
    select: { reviewer: { select: { id: true, status: true } } },
  })
  if (override?.reviewer && override.reviewer.status === UserStatus.active) return override.reviewer.id

  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { ownerId: true } })
  return project?.ownerId ?? null
}
