import { prisma } from './prisma'

export interface ApprovalStep { approverId: string; level: number }

/** 找某部门的 dept_leader（首个 active） */
async function findDeptLeader(deptId: string): Promise<string | null> {
  const leader = await prisma.user.findFirst({
    where: { departmentId: deptId, userRoles: { some: { role: { code: 'dept_leader' } } }, status: 'active' },
    select: { id: true },
  })
  return leader?.id ?? null
}

async function findCompanyHead(): Promise<string | null> {
  const head = await prisma.user.findFirst({
    where: { userRoles: { some: { role: { code: 'company_head' } } }, status: 'active' },
    select: { id: true },
  })
  return head?.id ?? null
}

async function findSystemAdmin(): Promise<string | null> {
  const admin = await prisma.user.findFirst({
    where: { userRoles: { some: { role: { code: 'system_admin' } } }, status: 'active' },
    select: { id: true },
  })
  return admin?.id ?? null
}

/**
 * 生成项目三级审批链（去重塌缩 + 部门快照固化）。
 * creator 非 company_head 时返回 [L1 直属, L2 上级, L3 最高]，缺失级跳过、相邻同人合并。
 * company_head 创建 → 返回 []（免审）。链空时 system_admin 兜底。
 */
export async function generateApprovalChain(
  creatorId: string,
  creatorDepartmentPath: string | null,
  creatorRoles: string[],
): Promise<ApprovalStep[]> {
  if (creatorRoles.includes('company_head')) return []

  const raw: (string | null)[] = []
  if (creatorDepartmentPath) {
    const parts = creatorDepartmentPath.split('/').filter(Boolean)
    // L1 直属部门负责人
    if (parts.length >= 1) raw.push(await findDeptLeader(parts[parts.length - 1]))
    // L2 上级部门负责人
    if (parts.length >= 2) raw.push(await findDeptLeader(parts[parts.length - 2]))
  }
  // L3 公司最高负责人
  raw.push(await findCompanyHead())

  // 去缺失 + 相邻去重塌缩
  const seen = new Set<string>()
  const chain: string[] = []
  for (const uid of raw) {
    if (uid && !seen.has(uid)) { seen.add(uid); chain.push(uid) }
  }

  // 降级：链空 → system_admin 兜底
  if (chain.length === 0) {
    const admin = await findSystemAdmin()
    if (admin) chain.push(admin)
  }
  if (chain.length === 0) return []  // 极端：连 system_admin 都没有

  return chain.map((approverId, i) => ({ approverId, level: i + 1 }))
}
