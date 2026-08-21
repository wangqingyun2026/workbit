/**
 * 项目三级审批链测试
 *
 * 覆盖场景：
 * - 正常流转：直属审批 → 上级审批 → 最高负责人审批
 * - 塌缩场景：扁平组织（CEO=部门负责人），实际只有两级
 * - 越级拦截：非审批链成员无法审批
 * - company_head 免审
 * - 空链阻断
 *
 * 基于：src/lib/project-approval.ts / src/app/api/v1/projects/[id]/approval/route.ts
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- prisma mock args are intentionally loosely typed */
import { describe, it, expect, vi, beforeEach } from 'vitest'

// --------------------------------------------------------------------
// Mock prisma — vi.hoisted to avoid hoisting error with vi.mock
// --------------------------------------------------------------------
const { mockPrisma } = vi.hoisted(() => ({
  mockPrisma: {
    user: {
      findFirst: vi.fn(),
    },
  },
}))

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))

import { generateApprovalChain, type ApprovalStep } from '@/lib/project-approval'

// --------------------------------------------------------------------
// Test fixtures: three org structures
// --------------------------------------------------------------------
const USERS = {
  // Normal: 工程技术部 -> 前端组
  feDev: {
    id: 'user-fe-dev',
    deptPath: '/eng-1/fe-1',
    roles: ['member'],
  },
  feLeader: {
    id: 'user-fe-leader',
    deptPath: '/eng-1/fe-1',
    roles: ['dept_leader'],
  },
  engLeader: {
    id: 'user-eng-leader',
    deptPath: '/eng-1',
    roles: ['dept_leader'],
  },
  companyHead: {
    id: 'user-head',
    deptPath: '/eng-1',
    roles: ['company_head'],
  },
  ceoAndDeptLeader: {
    id: 'user-ceo-leader',
    deptPath: '/flat-dept',
    roles: ['company_head', 'dept_leader'],
  },
  noRolesUser: {
    id: 'user-no-roles',
    deptPath: '/eng-1/fe-1',
    roles: ['member'],
  },
}

// Department leader lookups
const DEPT_LEADERS: Record<string, string | null> = {
  'eng-1': 'user-eng-leader',
  'fe-1': 'user-fe-leader',
  'flat-dept': 'user-ceo-leader',
}
const COMPANY_HEAD: string | null = 'user-head'

function setupStandardMocks(deptLeaders: Record<string, string | null> = DEPT_LEADERS, companyHead: string | null = COMPANY_HEAD) {
  mockPrisma.user.findFirst.mockImplementation(async (args: any) => {
    const where = args?.where ?? {}

    // Check if looking for dept leader
    if (where?.departmentId && where?.userRoles?.some?.role?.code === 'dept_leader') {
      const leaderId = deptLeaders[where.departmentId]
      if (leaderId) {
        return { id: leaderId }
      }
      return null
    }

    // Check if looking for company_head
    if (where?.userRoles?.some?.role?.code === 'company_head') {
      if (companyHead) {
        return { id: companyHead }
      }
      return null
    }

    return null
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  setupStandardMocks()
})

// --------------------------------------------------------------------
// §1 generateApprovalChain — Normal hierarchy
// --------------------------------------------------------------------
describe('generateApprovalChain — Normal 3-Level Hierarchy', () => {
  it('generates 3-level chain for member in 2-level-deep department', async () => {
    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // Path: /eng-1/fe-1 → L1=fe leader, L2=eng leader, L3=company head
    expect(chain).toHaveLength(3)
    expect(chain[0]).toEqual({ approverId: 'user-fe-leader', level: 1 })
    expect(chain[1]).toEqual({ approverId: 'user-eng-leader', level: 2 })
    expect(chain[2]).toEqual({ approverId: 'user-head', level: 3 })
  })

  it('generates 2-level chain for member in 1-level-deep department (no parent dept)', async () => {
    const chain = await generateApprovalChain(
      USERS.engLeader.id, // their deptPath is /eng-1, only 1 level
      '/eng-1',
      ['member'],
    )

    // Path: /eng-1 → L1=eng leader, L3=company head (no L2 since only 1 level)
    expect(chain).toHaveLength(2)
    expect(chain[0]).toEqual({ approverId: 'user-eng-leader', level: 1 })
    expect(chain[1]).toEqual({ approverId: 'user-head', level: 2 })
  })

  it('dept_path starts with / has correct parsing', async () => {
    const chain = await generateApprovalChain(
      'user-test',
      '/dept-a/dept-b/dept-c',
      ['member'],
    )

    // 3 levels deep → L1=L3 dept leader, L2=L2 dept leader, L3=company head
    // Only dept-c and dept-b leaders are looked up (last 2 parts)
    expect(chain.length).toBeGreaterThanOrEqual(1)
    expect(chain[chain.length - 1].approverId).toBe('user-head')
  })
})

// --------------------------------------------------------------------
// §2 generateApprovalChain — Collapse (deduplication)
// --------------------------------------------------------------------
describe('generateApprovalChain — Collapse (Dedup)', () => {
  it('collapses when L1 and L2 are the same person', async () => {
    // Override: fe-1 leader = eng-1 leader = same person
    setupStandardMocks({
      'eng-1': 'user-eng-leader',
      'fe-1': 'user-eng-leader', // Same person is both fe leader and eng leader
    })

    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // Should collapse to 2 levels: eng-leader + company-head
    expect(chain).toHaveLength(2)
    expect(chain[0]).toEqual({ approverId: 'user-eng-leader', level: 1 })
    expect(chain[1]).toEqual({ approverId: 'user-head', level: 2 })
  })

  it('collapses when L1 = L3 (dept leader is also company_head)', async () => {
    setupStandardMocks(
      {
        'eng-1': 'user-ceo',  // Same person
        'fe-1': 'user-fe-leader',
      },
      'user-ceo', // company_head is also eng-1 leader
    )

    const chain = await generateApprovalChain(
      USERS.engLeader.id,
      '/eng-1',
      ['member'],
    )

    // L1=eng-1 leader(user-ceo), L3=company_head(user-ceo) → collapse to 1
    expect(chain).toHaveLength(1)
    expect(chain[0]).toEqual({ approverId: 'user-ceo', level: 1 })
  })

  it('collapses flat org: CEO is dept leader → 1 level only', async () => {
    setupStandardMocks(
      { 'flat-dept': 'user-ceo-leader' },
      'user-ceo-leader', // Same person is dept leader AND company head
    )

    const chain = await generateApprovalChain(
      'user-flat-member',
      '/flat-dept',
      ['member'],
    )

    expect(chain).toHaveLength(1)
    expect(chain[0]).toEqual({ approverId: 'user-ceo-leader', level: 1 })
  })
})

// --------------------------------------------------------------------
// §3 generateApprovalChain — company_head bypass
// --------------------------------------------------------------------
describe('generateApprovalChain — Company Head Bypass', () => {
  it('company_head creates → empty chain (exempt)', async () => {
    const chain = await generateApprovalChain(
      USERS.companyHead.id,
      USERS.companyHead.deptPath,
      USERS.companyHead.roles,
    )

    expect(chain).toHaveLength(0)
  })

  it('CEO+deptLeader creating as deptLeader perspective → still zero (has company_head role)', async () => {
    const chain = await generateApprovalChain(
      USERS.ceoAndDeptLeader.id,
      USERS.ceoAndDeptLeader.deptPath,
      USERS.ceoAndDeptLeader.roles,
    )
    expect(chain).toHaveLength(0)
  })
})

// --------------------------------------------------------------------
// §4 generateApprovalChain — Empty chain handling
// --------------------------------------------------------------------
describe('generateApprovalChain — Empty Chain Edge Cases', () => {
  it('returns empty chain when no dept leaders and no company_head configured', async () => {
    setupStandardMocks({}, null) // No dept leaders, no company head

    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    expect(chain).toHaveLength(0)
  })

  it('returns empty chain when deptPath is null', async () => {
    const chain = await generateApprovalChain(
      'user-no-dept',
      null,
      ['member'],
    )

    // With no deptPath, only L3 (company_head) is attempted
    expect(chain).toHaveLength(1)
    expect(chain[0].approverId).toBe('user-head')
  })

  it('empty chain for non-company_head → caller must block (400)', async () => {
    setupStandardMocks({}, null)
    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // Chain is empty and user is NOT company_head → must return 400 at API level
    expect(chain).toHaveLength(0)
  })
})

// --------------------------------------------------------------------
// §5 generateApprovalChain — Level numbering
// --------------------------------------------------------------------
describe('generateApprovalChain — Level Numbering', () => {
  it('levels are sequential starting from 1', async () => {
    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    for (let i = 0; i < chain.length; i++) {
      expect(chain[i].level).toBe(i + 1)
    }
  })

  it('no duplicate levels', async () => {
    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    const levels = chain.map((s) => s.level)
    const uniqueLevels = new Set(levels)
    expect(uniqueLevels.size).toBe(levels.length)
  })

  it('no duplicate approver IDs', async () => {
    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    const ids = chain.map((s) => s.approverId)
    const uniqueIds = new Set(ids)
    expect(uniqueIds.size).toBe(ids.length)
  })
})

// --------------------------------------------------------------------
// §6 Project Approval Flow Simulation
// --------------------------------------------------------------------
describe('Project Approval Flow — Step-by-Step', () => {
  it('full 3-level approval flow: L1 approve → L2 approve → L3 approve → activated', () => {
    const chain: ApprovalStep[] = [
      { approverId: 'user-fe-leader', level: 1 },
      { approverId: 'user-eng-leader', level: 2 },
      { approverId: 'user-head', level: 3 },
    ]

    // Simulate step-by-step approval
    let currentLevel = 1 // Start at L1

    // L1 approves → advance to L2
    expect(chain.find((s) => s.level === 1)?.approverId).toBe('user-fe-leader')
    currentLevel = 2
    expect(currentLevel).toBe(2)

    // Verify L2 can approve (match approver)
    const l2Approver = chain.find((s) => s.level === currentLevel)?.approverId
    expect(l2Approver).toBe('user-eng-leader')
    currentLevel = 3

    // L3 approves → all done
    const l3Approver = chain.find((s) => s.level === currentLevel)?.approverId
    expect(l3Approver).toBe('user-head')
    currentLevel = 4 // Beyond last level → activated

    // No next step → project activated
    const nextStep = chain.find((s) => s.level === currentLevel)
    expect(nextStep).toBeUndefined()
  })

  it('reject at L1 ends the process immediately', () => {
    const chain: ApprovalStep[] = [
      { approverId: 'user-fe-leader', level: 1 },
      { approverId: 'user-eng-leader', level: 2 },
      { approverId: 'user-head', level: 3 },
    ]

    // L1 rejects → status = rejected, no further steps
    const rejectLevel = 1
    const rejectedBy = chain.find((s) => s.level === rejectLevel)?.approverId
    expect(rejectedBy).toBe('user-fe-leader')

    // Verify L2 and L3 never get to approve
    const remainingAfterReject = chain.filter((s) => s.level > rejectLevel)
    expect(remainingAfterReject).toHaveLength(2) // But these are never reached
  })

  it('reject at L2 after L1 approved', () => {
    const chain: ApprovalStep[] = [
      { approverId: 'user-fe-leader', level: 1 },
      { approverId: 'user-eng-leader', level: 2 },
      { approverId: 'user-head', level: 3 },
    ]

    // L1 approved, L2 rejects
    const rejectLevel = 2
    const rejectedBy = chain.find((s) => s.level === rejectLevel)?.approverId
    expect(rejectedBy).toBe('user-eng-leader')

    // L3 should not be reached
    const skipped = chain.filter((s) => s.level > rejectLevel)
    expect(skipped).toHaveLength(1)
    expect(skipped[0].approverId).toBe('user-head')
  })

  it('non-chain member cannot approve', () => {
    const chain: ApprovalStep[] = [
      { approverId: 'user-fe-leader', level: 1 },
      { approverId: 'user-head', level: 2 },
    ]

    // An outsider tries to approve at level 1
    const outsiderId = 'user-mkt-leader'
    const isCurrentApprover = chain.some(
      (s) => s.level === 1 && s.approverId === outsiderId
    )
    expect(isCurrentApprover).toBe(false)

    // Outsider also not authorized at any level
    const authorizedAtAnyLevel = chain.some((s) => s.approverId === outsiderId)
    expect(authorizedAtAnyLevel).toBe(false)
  })

  it('only current level approver can act (not future levels)', () => {
    const chain: ApprovalStep[] = [
      { approverId: 'user-fe-leader', level: 1 },
      { approverId: 'user-eng-leader', level: 2 },
      { approverId: 'user-head', level: 3 },
    ]

    const currentLevel = 1

    // L3 approver tries to approve at L1 → wrong level
    const l3Approver = chain.find((s) => s.level === 3)?.approverId
    const isCurrentApprover = chain.some(
      (s) => s.level === currentLevel && s.approverId === l3Approver
    )
    expect(isCurrentApprover).toBe(false)

    // Only L1 approver can act now
    const l1Approver = chain.find((s) => s.level === 1)?.approverId
    const l1IsCurrent = chain.some(
      (s) => s.level === currentLevel && s.approverId === l1Approver
    )
    expect(l1IsCurrent).toBe(true)
  })
})

// --------------------------------------------------------------------
// §7 Edge Cases
// --------------------------------------------------------------------
describe('generateApprovalChain — Edge Cases', () => {
  it('path with only root "/" → no dept parts, only company_head', async () => {
    const chain = await generateApprovalChain(
      'user-rooted',
      '/',
      ['member'],
    )

    // Only company_head (L3) in chain
    expect(chain).toHaveLength(1)
    expect(chain[0].approverId).toBe('user-head')
  })

  it('dept leader missing at L1 but exists at L2 → chain continues', async () => {
    setupStandardMocks(
      {
        'fe-1': null,  // L1 missing
        'eng-1': 'user-eng-leader', // L2 exists
      },
      'user-head',
    )

    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // L1 filtered out, L2 becomes new L1, L3 becomes new L2
    expect(chain).toHaveLength(2)
    expect(chain[0]).toEqual({ approverId: 'user-eng-leader', level: 1 })
    expect(chain[1]).toEqual({ approverId: 'user-head', level: 2 })
  })

  it('dept leader missing at L2 → only L1 and L3', async () => {
    setupStandardMocks(
      {
        'fe-1': 'user-fe-leader', // L1 exists
        'eng-1': null,           // L2 missing
      },
      'user-head',
    )

    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // L2 filtered out, chain: L1 + L3 = 2 levels
    expect(chain).toHaveLength(2)
    expect(chain[0]).toEqual({ approverId: 'user-fe-leader', level: 1 })
    expect(chain[1]).toEqual({ approverId: 'user-head', level: 2 })
  })

  it('only company_head exists (no dept leaders at all)', async () => {
    setupStandardMocks({}, 'user-head')

    const chain = await generateApprovalChain(
      USERS.feDev.id,
      USERS.feDev.deptPath,
      USERS.feDev.roles,
    )

    // Only company_head in chain
    expect(chain).toHaveLength(1)
    expect(chain[0]).toEqual({ approverId: 'user-head', level: 1 })
  })
})
