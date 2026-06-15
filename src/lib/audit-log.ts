import { createHash } from 'crypto'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'

/** Deterministic JSON for stable hashing: recursively sorts object keys. */
function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return '[' + value.map(canonicalize).join(',') + ']'
  const obj = value as Record<string, unknown>
  return '{' + Object.keys(obj).sort().map((k) => `${JSON.stringify(k)}:${canonicalize(obj[k])}`).join(',') + '}'
}

/** Audit-chain link: H(prevHash | canonical(detail)). */
function computeHash(prevHash: string | null, detail: unknown): string {
  return createHash('sha256').update(`${prevHash ?? ''}|${canonicalize(detail)}`).digest('hex')
}

interface AuditEntry {
  userId: string
  action: string
  entityType: string
  entityId: string
  detail: unknown
}

/**
 * Append an operation-log entry chained to the latest existing hash.
 * prevHash = previous record's hash (null for the first record); the
 * record's own hash = H(prevHash | canonical(detail)).
 */
export async function appendOperationLog(entry: AuditEntry): Promise<void> {
  const last = await prisma.operationLog.findFirst({
    orderBy: { createdAt: 'desc' },
    select: { hash: true },
  })
  const prevHash = last?.hash ?? null
  const hash = computeHash(prevHash, entry.detail)
  await prisma.operationLog.create({
    data: {
      userId: entry.userId,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      detail: entry.detail as Prisma.InputJsonValue,
      prevHash,
      hash,
    },
  })
}

/**
 * Walk the audit chain and verify every link: prevHash chains correctly
 * and each record's hash matches H(prevHash | canonical(detail)).
 * Returns the id of the first broken record, or null if the chain is intact.
 */
export async function verifyAuditChain(): Promise<{ valid: boolean; brokenAt: string | null }> {
  const logs = await prisma.operationLog.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, prevHash: true, hash: true, detail: true },
  })
  let expectedPrev: string | null = null
  for (const log of logs) {
    if (log.prevHash !== expectedPrev) return { valid: false, brokenAt: log.id }
    if (log.hash !== computeHash(log.prevHash, log.detail)) return { valid: false, brokenAt: log.id }
    expectedPrev = log.hash
  }
  return { valid: true, brokenAt: null }
}
