/**
 * Org-Scope Security Matrix Tests (SEC-01~SEC-40)
 *
 * Covers PRD 11.3 security use cases:
 * - Cross-org data isolation
 * - Role-based permission boundaries within same org
 * - API-layer permission enforcement
 *
 * Based on: src/lib/org-scope.ts / src/lib/permissions.ts
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- prisma mock args are intentionally loosely typed */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { UserStatus } from '@prisma/client'

// --------------------------------------------------------------------
// Mock prisma & redis — vi.hoisted to avoid hoisting error with vi.mock
// --------------------------------------------------------------------
const { mockPrisma, mockRedisObj } = vi.hoisted(() => {
  const _mockPrisma = {
    department: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    projectReviewerConfig: {
      findUnique: vi.fn(),
    },
    project: {
      findUnique: vi.fn(),
    },
  }
  const _mockRedis = {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue('OK'),
    keys: vi.fn().mockResolvedValue([]),
    del: vi.fn().mockResolvedValue(0),
  }
  return { mockPrisma: _mockPrisma, mockRedisObj: _mockRedis }
})

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }))
vi.mock('@/lib/redis', () => ({ redis: mockRedisObj }))

import { buildOrgScopeFilter, buildTaskScopeFilter, canAssignTo, childPathPrefix, resolveReviewer } from '@/lib/org-scope'
import { checkPermission, requirePermission } from '@/lib/permissions'

// --------------------------------------------------------------------
// Test data: a 2-level department hierarchy
//   path convention (from seed.ts): path = ancestor IDs only (NOT self)
//   /                   (root, virtual, path='-', id='root')
//   En-Engineering      (id: eng-1, parent=root, path='/root')
//     Fe-Team           (id: fe-1,  parent=eng-1, path='/root/eng-1')
//     Be-Team           (id: be-1,  parent=eng-1, path='/root/eng-1')
//   Marketing           (id: mkt-1, parent=root, path='/root')
// --------------------------------------------------------------------
const DEPTS = {
  eng: { id: 'eng-1', path: '/root', level: 1 },
  fe: { id: 'fe-1', path: '/root/eng-1', level: 2 },
  be: { id: 'be-1', path: '/root/eng-1', level: 2 },
  mkt: { id: 'mkt-1', path: '/root', level: 1 },
}

const USERS = {
  admin: { id: 'user-admin', departmentId: null, roles: ['system_admin'] },
  head: { id: 'user-head', departmentId: 'eng-1', roles: ['company_head'] },
  engLeader: { id: 'user-eng-leader', departmentId: 'eng-1', roles: ['dept_leader'] },
  feLeader: { id: 'user-fe-leader', departmentId: 'fe-1', roles: ['dept_leader'] },
  feDev: { id: 'user-fe-dev', departmentId: 'fe-1', roles: ['member'] },
  beDev: { id: 'user-be-dev', departmentId: 'be-1', roles: ['member'] },
  mktLeader: { id: 'user-mkt-leader', departmentId: 'mkt-1', roles: ['dept_leader'] },
}

function setupMockUsers() {
  const userMap: Record<string, any> = {
    'user-admin': { id: 'user-admin', departmentId: null, userRoles: [{ role: { code: 'system_admin' } }] },
    'user-head': { id: 'user-head', departmentId: 'eng-1', department: DEPTS.eng, userRoles: [{ role: { code: 'company_head' } }] },
    'user-eng-leader': { id: 'user-eng-leader', departmentId: 'eng-1', department: DEPTS.eng, userRoles: [{ role: { code: 'dept_leader' } }] },
    'user-fe-leader': { id: 'user-fe-leader', departmentId: 'fe-1', department: DEPTS.fe, userRoles: [{ role: { code: 'dept_leader' } }] },
    'user-fe-dev': { id: 'user-fe-dev', departmentId: 'fe-1', department: DEPTS.fe, userRoles: [{ role: { code: 'member' } }] },
    'user-be-dev': { id: 'user-be-dev', departmentId: 'be-1', department: DEPTS.be, userRoles: [{ role: { code: 'member' } }] },
    'user-mkt-leader': { id: 'user-mkt-leader', departmentId: 'mkt-1', department: DEPTS.mkt, userRoles: [{ role: { code: 'dept_leader' } }] },
  }

  const deptMap: Record<string, any> = {
    'eng-1': DEPTS.eng,
    'fe-1': DEPTS.fe,
    'be-1': DEPTS.be,
    'mkt-1': DEPTS.mkt,
  }

  mockPrisma.user.findUnique.mockImplementation(async (args: any) => {
    const id = args?.where?.id
    return userMap[id] ?? null
  })

  mockPrisma.department.findUnique.mockImplementation(async (args: any) => {
    const id = args?.where?.id
    return deptMap[id] ?? null
  })

  mockPrisma.department.findMany.mockImplementation(async (args: any) => {
    const where = args?.where ?? {}
    const OR = where?.OR as any[] | undefined
    if (OR) {
      const ids: string[] = []
      for (const clause of OR) {
        if (clause.id) ids.push(clause.id)
      }
      return ids.map((id) => ({ id }))
    }
    return []
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  setupMockUsers()
})

// --------------------------------------------------------------------
// S1 childPathPrefix
// --------------------------------------------------------------------
describe('childPathPrefix', () => {
  it('root prefix is /{id}', () => {
    expect(childPathPrefix({ id: 'eng-1', path: '/' })).toBe('/eng-1')
  })

  it('level-1 prefix (parent chain = /root)', () => {
    expect(childPathPrefix({ id: 'fe-1', path: '/root/eng-1' })).toBe('/root/eng-1/fe-1')
  })
})

// --------------------------------------------------------------------
// S2 buildOrgScopeFilter
// --------------------------------------------------------------------
describe('buildOrgScopeFilter — SEC-01~SEC-10', () => {
  it('SEC-01: system_admin sees everything (empty filter)', async () => {
    const filter = await buildOrgScopeFilter(USERS.admin.id, USERS.admin.departmentId, USERS.admin.roles)
    expect(filter).toEqual({})
  })

  it('SEC-02: company_head sees everything (empty filter)', async () => {
    const filter = await buildOrgScopeFilter(USERS.head.id, USERS.head.departmentId, USERS.head.roles)
    expect(filter).toEqual({})
  })

  it('SEC-03: dept_leader sees own dept + sub-depts + own assignments/creations', async () => {
    const filter = await buildOrgScopeFilter(USERS.engLeader.id, USERS.engLeader.departmentId, USERS.engLeader.roles)
    expect(filter).toHaveProperty('OR')
    expect(Array.isArray(filter.OR)).toBe(true)
    const hasDeptFilter = (filter.OR as any[]).some((c) => c.departmentId?.in)
    const hasAssigneeFilter = (filter.OR as any[]).some((c) => c.assigneeId)
    const hasCreatorFilter = (filter.OR as any[]).some((c) => c.creatorId)
    expect(hasDeptFilter).toBe(true)
    expect(hasAssigneeFilter).toBe(true)
    expect(hasCreatorFilter).toBe(true)
  })

  it('SEC-04: member sees only own dept + own assignments/creations', async () => {
    const filter = await buildOrgScopeFilter(USERS.feDev.id, USERS.feDev.departmentId, USERS.feDev.roles)
    expect(filter).toHaveProperty('OR')
    const conditions = filter.OR as any[]
    expect(conditions.some((c) => c.departmentId?.in)).toBe(true)
    expect(conditions.some((c) => c.assigneeId === USERS.feDev.id)).toBe(true)
    expect(conditions.some((c) => c.creatorId === USERS.feDev.id)).toBe(true)
  })

  it('SEC-05: user without department sees only own assignments', async () => {
    const filter = await buildOrgScopeFilter('user-no-dept', null, ['member'])
    expect(filter).toEqual({ assigneeId: 'user-no-dept' })
  })

  it('SEC-06: scope filter has exactly 3 OR clauses for normal member', async () => {
    const filter = await buildOrgScopeFilter(USERS.feDev.id, USERS.feDev.departmentId, USERS.feDev.roles)
    expect(filter.OR).toHaveLength(3)
  })
})

// --------------------------------------------------------------------
// S3 buildTaskScopeFilter
// --------------------------------------------------------------------
describe('buildTaskScopeFilter — SEC-11~SEC-20', () => {
  it('SEC-11: system_admin sees all tasks (empty filter)', async () => {
    const filter = await buildTaskScopeFilter(USERS.admin.id, USERS.admin.departmentId, USERS.admin.roles)
    expect(filter).toEqual({})
  })

  it('SEC-12: company_head sees all tasks (empty filter)', async () => {
    const filter = await buildTaskScopeFilter(USERS.head.id, USERS.head.departmentId, USERS.head.roles)
    expect(filter).toEqual({})
  })

  it('SEC-13: member sees own assigned + created + collaborator tasks', async () => {
    const filter = await buildTaskScopeFilter(USERS.feDev.id, USERS.feDev.departmentId, USERS.feDev.roles)
    const conditions = filter.OR as any[]
    expect(conditions.some((c) => c.assigneeId === USERS.feDev.id)).toBe(true)
    expect(conditions.some((c) => c.creatorId === USERS.feDev.id)).toBe(true)
    expect(conditions.some((c) => c.collaborators?.some)).toBe(true)
  })

  it('SEC-14: dept_leader sees subordinates tasks', async () => {
    const filter = await buildTaskScopeFilter(USERS.engLeader.id, USERS.engLeader.departmentId, USERS.engLeader.roles)
    const conditions = filter.OR as any[]
    const hasDeptScope = conditions.some((c) => c.assignee?.departmentId?.in)
    expect(hasDeptScope).toBe(true)
  })

  it('SEC-15: member does NOT see dept_leader subordinate scope', async () => {
    const filter = await buildTaskScopeFilter(USERS.feDev.id, USERS.feDev.departmentId, USERS.feDev.roles)
    const conditions = filter.OR as any[]
    const hasDeptScope = conditions.some((c) => c.assignee?.departmentId?.in)
    expect(hasDeptScope).toBe(false)
  })

  it('SEC-16: task scope filter for member has exactly 3 ORs (no dept scope)', async () => {
    const filter = await buildTaskScopeFilter(USERS.feDev.id, USERS.feDev.departmentId, USERS.feDev.roles)
    expect(filter.OR).toHaveLength(3)
  })

  it('SEC-17: task scope filter for dept_leader has exactly 4 ORs', async () => {
    const filter = await buildTaskScopeFilter(USERS.engLeader.id, USERS.engLeader.departmentId, USERS.engLeader.roles)
    expect(filter.OR).toHaveLength(4)
  })
})

// --------------------------------------------------------------------
// S4 canAssignTo — Cross-org assignment checks
// --------------------------------------------------------------------
describe('canAssignTo — SEC-21~SEC-30', () => {
  it('SEC-21: can assign to same department member', async () => {
    const result = await canAssignTo(USERS.feLeader.id, USERS.feDev.id)
    expect(result).toBe(true)
  })

  it('SEC-22: can assign to subordinate department member (eng leader -> fe dev)', async () => {
    const result = await canAssignTo(USERS.engLeader.id, USERS.feDev.id)
    expect(result).toBe(true)
  })

  it('SEC-23: cannot assign to sibling department (fe leader -> be dev)', async () => {
    const result = await canAssignTo(USERS.feLeader.id, USERS.beDev.id)
    expect(result).toBe(false)
  })

  it('SEC-24: cannot assign to different org (fe leader -> mkt leader)', async () => {
    const result = await canAssignTo(USERS.feLeader.id, USERS.mktLeader.id)
    expect(result).toBe(false)
  })

  it('SEC-25: company_head can assign to anyone', async () => {
    const result = await canAssignTo(USERS.head.id, USERS.feDev.id)
    expect(result).toBe(true)
  })

  it('SEC-26: company_head can assign across orgs', async () => {
    const result = await canAssignTo(USERS.head.id, USERS.mktLeader.id)
    expect(result).toBe(true)
  })

  it('SEC-27: returns false if assigner not found', async () => {
    mockPrisma.user.findUnique.mockResolvedValueOnce(null)
    mockPrisma.user.findUnique.mockResolvedValueOnce(null)
    const result = await canAssignTo('nonexistent', USERS.feDev.id)
    expect(result).toBe(false)
  })

  it('SEC-28: returns false if target not found', async () => {
    const result = await canAssignTo(USERS.feLeader.id, 'nonexistent')
    expect(result).toBe(false)
  })

  it('SEC-29: returns false if assigner has no department (not company_head)', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({ id: 'no-dept', department: null, userRoles: [] })
      .mockResolvedValueOnce({ id: USERS.feDev.id, department: DEPTS.fe, userRoles: [] })
    const result = await canAssignTo('no-dept', USERS.feDev.id)
    expect(result).toBe(false)
  })

  it('SEC-30: returns false if target has no department', async () => {
    mockPrisma.user.findUnique
      .mockResolvedValueOnce({ id: USERS.feLeader.id, department: DEPTS.fe, userRoles: [{ role: { code: 'dept_leader' } }] })
      .mockResolvedValueOnce({ id: 'no-dept', department: null, userRoles: [] })
    const result = await canAssignTo(USERS.feLeader.id, 'no-dept')
    expect(result).toBe(false)
  })
})

// --------------------------------------------------------------------
// S5 resolveReviewer
// --------------------------------------------------------------------
describe('resolveReviewer', () => {
  it('returns overridden reviewer if configured and active', async () => {
    mockPrisma.projectReviewerConfig.findUnique.mockResolvedValueOnce({
      reviewer: { id: 'reviewer-1', status: UserStatus.active },
    })
    const result = await resolveReviewer('proj-1', 'assignee-1')
    expect(result).toBe('reviewer-1')
  })

  it('falls back to project owner if reviewer is disabled', async () => {
    mockPrisma.projectReviewerConfig.findUnique.mockResolvedValueOnce({
      reviewer: { id: 'reviewer-1', status: UserStatus.disabled },
    })
    mockPrisma.project.findUnique.mockResolvedValueOnce({ ownerId: 'proj-owner' })
    const result = await resolveReviewer('proj-1', 'assignee-1')
    expect(result).toBe('proj-owner')
  })

  it('falls back to project owner if no override configured', async () => {
    mockPrisma.projectReviewerConfig.findUnique.mockResolvedValueOnce(null)
    mockPrisma.project.findUnique.mockResolvedValueOnce({ ownerId: 'proj-owner' })
    const result = await resolveReviewer('proj-1', 'assignee-1')
    expect(result).toBe('proj-owner')
  })

  it('returns null if project not found', async () => {
    mockPrisma.projectReviewerConfig.findUnique.mockResolvedValueOnce(null)
    mockPrisma.project.findUnique.mockResolvedValueOnce(null)
    const result = await resolveReviewer('nonexistent', 'assignee-1')
    expect(result).toBeNull()
  })
})

// --------------------------------------------------------------------
// S6 Permissions (RBAC) — SEC-31~SEC-40
// --------------------------------------------------------------------
describe('Permissions RBAC — SEC-31~SEC-40', () => {
  function setupPermissions(userId: string, permCodes: string[], roleCodes: string[]) {
    mockPrisma.user.findUnique.mockImplementation(async (args: any) => {
      if (args?.where?.id === userId) {
        return {
          id: userId,
          userRoles: roleCodes.map((code) => ({
            role: {
              code,
              permissions: permCodes.map((pc) => ({ permission: { code: pc } })),
            },
          })),
        }
      }
      return null
    })
    mockRedisObj.get.mockResolvedValue(null) // Force DB load
  }

  beforeEach(() => {
    mockRedisObj.get.mockResolvedValue(null)
    mockRedisObj.set.mockResolvedValue('OK')
  })

  it('SEC-31: user with permission code passes checkPermission', async () => {
    setupPermissions('user-1', ['task:create', 'task:edit'], ['member'])
    const hasPerm = await checkPermission('user-1', 'task:create')
    expect(hasPerm).toBe(true)
  })

  it('SEC-32: user without permission code fails checkPermission', async () => {
    setupPermissions('user-1', ['task:edit'], ['member'])
    const hasPerm = await checkPermission('user-1', 'task:create')
    expect(hasPerm).toBe(false)
  })

  it('SEC-33: nonexistent user fails checkPermission', async () => {
    setupPermissions('user-1', ['task:create'], ['member'])
    const hasPerm = await checkPermission('nonexistent', 'task:create')
    expect(hasPerm).toBe(false)
  })

  it('SEC-34: cache hit returns permissions without DB call', async () => {
    const cached = { permissions: ['task:create', 'task:edit'], isSystemAdmin: false }
    mockRedisObj.get.mockResolvedValueOnce(JSON.stringify(cached))
    const hasPerm = await checkPermission('user-cached', 'task:create')
    expect(hasPerm).toBe(true)
  })

  it('SEC-35: requirePermission returns null when allowed', async () => {
    setupPermissions('user-1', ['project:create'], ['member'])
    const result = await requirePermission('user-1', 'project:create')
    expect(result).toBeNull()
  })

  it('SEC-36: requirePermission returns 403 response when denied', async () => {
    setupPermissions('user-1', ['task:view'], ['member'])
    const result = await requirePermission('user-1', 'project:create')
    expect(result).not.toBeNull()
    expect(result?.status).toBe(403)
  })

  it('SEC-37: permission with multiple roles aggregates correctly', async () => {
    mockPrisma.user.findUnique.mockImplementation(async () => {
      return {
        id: 'user-1',
        userRoles: [
          {
            role: {
              code: 'member',
              permissions: [
                { permission: { code: 'task:view' } },
                { permission: { code: 'task:create' } },
              ],
            },
          },
          {
            role: {
              code: 'dept_leader',
              permissions: [
                { permission: { code: 'task:assign' } },
              ],
            },
          },
        ],
      }
    })

    const tasks = await checkPermission('user-1', 'task:create')
    const assign = await checkPermission('user-1', 'task:assign')
    const view = await checkPermission('user-1', 'task:view')
    const delete_ = await checkPermission('user-1', 'task:delete')

    expect(tasks).toBe(true)
    expect(assign).toBe(true)
    expect(view).toBe(true)
    expect(delete_).toBe(false)
  })

  it('SEC-38: empty permission set fails all checks', async () => {
    setupPermissions('user-1', [], ['member'])
    const hasPerm = await checkPermission('user-1', 'task:view')
    expect(hasPerm).toBe(false)
  })

  it('SEC-39: OPERATIONS-level permission not granted to member role', async () => {
    setupPermissions('user-1', ['task:view', 'task:create'], ['member'])
    const hasPerm = await checkPermission('user-1', 'project:delete')
    expect(hasPerm).toBe(false)
  })

  it('SEC-40: system_admin no longer gets business write short-circuit', async () => {
    setupPermissions('user-1', ['system:config', 'system:log_view'], ['system_admin'])
    const hasTaskCreate = await checkPermission('user-1', 'task:create')
    expect(hasTaskCreate).toBe(false)
    const hasConfig = await checkPermission('user-1', 'system:config')
    expect(hasConfig).toBe(true)
  })
})
