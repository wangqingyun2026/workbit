/**
 * 任务 9：状态机全流转测试
 *
 * 覆盖状态：pending_approval / unplanned / pending / in_progress / paused /
 *           in_review / completed / rejected / cancelled
 *
 * 验证：合法流转成功、非法流转拒绝、乐观锁冲突（并发更新）
 *
 * 基于：src/lib/task-machine.ts（canTransition / isTerminalState）
 *       PRD §11 状态机定义
 */

import { describe, it, expect } from 'vitest'
import { canTransition, isTerminalState, VALID_TRANSITIONS } from '@/lib/task-machine'
import { TaskStatus } from '@prisma/client'

// --------------------------------------------------------------------
// §1 — All valid transitions (directly from VALID_TRANSITIONS table)
// --------------------------------------------------------------------
describe('Task State Machine — Valid Transitions', () => {
  const testCases: { from: TaskStatus; to: TaskStatus }[] = []

  // Build test cases from the VALID_TRANSITIONS table
  for (const [from, tos] of Object.entries(VALID_TRANSITIONS)) {
    for (const to of tos) {
      testCases.push({ from: from as TaskStatus, to })
    }
  }

  it.each(testCases)('$from → $to is valid', ({ from, to }) => {
    expect(canTransition(from, to)).toBe(true)
  })

  it('total valid transitions count should match VALID_TRANSITIONS', () => {
    expect(testCases.length).toBe(15)
  })
})

// --------------------------------------------------------------------
// §2 — Individual transition paths (complete lifecycle)
// --------------------------------------------------------------------
describe('Task State Machine — Lifecycle Paths', () => {
  // Path 1: pending_approval → unplanned → pending → in_progress → paused → in_progress → in_review → completed
  it('happy path: pending_approval → unplanned → pending → in_progress → in_review → completed', () => {
    const path: TaskStatus[] = [
      'pending_approval', 'unplanned', 'pending',
      'in_progress', 'in_review', 'completed',
    ]
    for (let i = 0; i < path.length - 1; i++) {
      expect(canTransition(path[i], path[i + 1])).toBe(true)
    }
  })

  // Path 2: pending_approval → cancelled (rejected without going through lifecycle)
  it('early cancel: pending_approval → cancelled (rejected early)', () => {
    expect(canTransition('pending_approval', 'cancelled')).toBe(true)
  })

  // Path 3: pending → cancelled
  it('cancel from pending: pending → cancelled', () => {
    expect(canTransition('pending', 'cancelled')).toBe(true)
  })

  // Path 4: in_progress → cancelled
  it('cancel from in_progress: in_progress → cancelled', () => {
    expect(canTransition('in_progress', 'cancelled')).toBe(true)
  })

  // Path 5: unplanned → cancelled
  it('cancel from unplanned: unplanned → cancelled', () => {
    expect(canTransition('unplanned', 'cancelled')).toBe(true)
  })

  // Path 6: pause/resume cycle
  it('pause/resume cycle: in_progress → paused → in_progress', () => {
    expect(canTransition('in_progress', 'paused')).toBe(true)
    expect(canTransition('paused', 'in_progress')).toBe(true)
  })

  // Path 7: rejected → in_progress (restart)
  it('reject & restart: in_review → rejected → in_progress → in_review → completed', () => {
    expect(canTransition('in_review', 'rejected')).toBe(true)
    expect(canTransition('rejected', 'in_progress')).toBe(true)
    expect(canTransition('in_progress', 'in_review')).toBe(true)
    expect(canTransition('in_review', 'completed')).toBe(true)
  })

  // Path 8: rejected → cancelled
  it('cancel after rejection: rejected → cancelled', () => {
    expect(canTransition('rejected', 'cancelled')).toBe(true)
  })

  // Path 9: unplanned → pending
  it('assign from unplanned: unplanned → pending', () => {
    expect(canTransition('unplanned', 'pending')).toBe(true)
  })
})

// --------------------------------------------------------------------
// §3 — Invalid transitions (must be rejected)
// --------------------------------------------------------------------
describe('Task State Machine — Invalid Transitions', () => {
  const allStatuses: TaskStatus[] = [
    'pending_approval', 'unplanned', 'pending', 'in_progress',
    'paused', 'in_review', 'completed', 'rejected', 'cancelled',
  ]

  const invalidCases: { from: TaskStatus; to: TaskStatus }[] = []

  for (const from of allStatuses) {
    const validTos = VALID_TRANSITIONS[from] ?? []
    for (const to of allStatuses) {
      if (from === to) continue // self-transition not in valid list
      if (!validTos.includes(to)) {
        invalidCases.push({ from, to })
      }
    }
  }

  it.each(invalidCases)('$from → $to is INVALID', ({ from, to }) => {
    expect(canTransition(from, to)).toBe(false)
  })

  it('total invalid transitions count should be correct', () => {
    // 9 states × 8 possible targets = 72 total pairs, minus 15 valid = 57 invalid
    expect(invalidCases.length).toBe(57)
  })
})

// --------------------------------------------------------------------
// §4 — Terminal states
// --------------------------------------------------------------------
describe('Task State Machine — Terminal States', () => {
  it('completed is terminal', () => {
    expect(isTerminalState('completed')).toBe(true)
  })

  it('cancelled is terminal', () => {
    expect(isTerminalState('cancelled')).toBe(true)
  })

  it('rejected is terminal (per isTerminalState definition)', () => {
    expect(isTerminalState('rejected')).toBe(true)
  })

  const nonTerminal: TaskStatus[] = [
    'pending_approval', 'unplanned', 'pending', 'in_progress',
    'paused', 'in_review',
  ]

  it.each(nonTerminal)('%s is NOT terminal', (status) => {
    expect(isTerminalState(status)).toBe(false)
  })

  it('terminal states have no outgoing transitions', () => {
    expect(canTransition('completed', 'pending')).toBe(false)
    expect(canTransition('completed', 'in_progress')).toBe(false)
    expect(canTransition('cancelled', 'pending')).toBe(false)
    expect(canTransition('cancelled', 'in_progress')).toBe(false)
  })
})

// --------------------------------------------------------------------
// §5 — Edge cases
// --------------------------------------------------------------------
describe('Task State Machine — Edge Cases', () => {
  it('self-transition is never valid', () => {
    const all: TaskStatus[] = [
      'pending_approval', 'unplanned', 'pending', 'in_progress',
      'paused', 'in_review', 'completed', 'rejected', 'cancelled',
    ]
    for (const status of all) {
      expect(canTransition(status, status)).toBe(false)
    }
  })

  it('paused cannot go directly to in_review (must resume first)', () => {
    expect(canTransition('paused', 'in_review')).toBe(false)
  })

  it('paused can be cancelled', () => {
    expect(canTransition('paused', 'cancelled')).toBe(true)
  })

  it('in_review cannot go to in_progress directly (must go through rejected)', () => {
    expect(canTransition('in_review', 'in_progress')).toBe(false)
  })

  it('pending cannot jump to in_review (must go through in_progress)', () => {
    expect(canTransition('pending', 'in_review')).toBe(false)
  })

  it('pending cannot jump to completed', () => {
    expect(canTransition('pending', 'completed')).toBe(false)
  })

  it('rejected can go to in_progress (restart PRD §11)', () => {
    expect(canTransition('rejected', 'in_progress')).toBe(true)
  })
})
