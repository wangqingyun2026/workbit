'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'

interface ApprovalStep {
  id: string
  level: number
  action: string | null
  comment: string | null
  approver: { id: string; name: string } | null
}

interface ApprovalProgressProps {
  projectId: string
  projectStatus: string
  approvals: ApprovalStep[]
  currentApprovalLevel: number | null
  currentApproverId: string | null
}

export function ApprovalProgress({
  projectId,
  projectStatus,
  approvals,
  currentApprovalLevel,
  currentApproverId,
}: ApprovalProgressProps) {
  const router = useRouter()
  const [me, setMe] = useState<{ id: string; roles: { code: string }[] } | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((j) => setMe(j.data))
      .catch(() => {})
  }, [])

  const isCurrentApprover =
    currentApproverId === me?.id || me?.roles?.some((r) => r.code === 'company_head')

  const showButtons = projectStatus === 'pending_approval' && isCurrentApprover
  const isRejected = projectStatus === 'rejected'
  const isActive = projectStatus === 'active'

  // Only render when there are approvals or status warrants display
  if (!approvals || approvals.length === 0) return null

  async function approve() {
    if (loading) return
    setLoading(true)
    try {
      await fetch(`/api/v1/projects/${projectId}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  async function reject() {
    const comment = prompt('驳回原因（必填）')
    if (!comment) return
    if (loading) return
    setLoading(true)
    try {
      await fetch(`/api/v1/projects/${projectId}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', comment }),
      })
      router.refresh()
    } finally {
      setLoading(false)
    }
  }

  function getBadgeVariant(step: ApprovalStep) {
    if (isActive || (step.action === 'approve')) return 'secondary' as const
    if (step.action === 'reject') return 'destructive' as const
    if (currentApprovalLevel != null && step.level < currentApprovalLevel) return 'secondary' as const
    if (currentApprovalLevel != null && step.level === currentApprovalLevel) return 'default' as const
    return 'outline' as const
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">审批进度</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {approvals.map((a) => (
          <div key={a.id} className="flex items-center gap-2 text-sm">
            <Badge variant={getBadgeVariant(a)}>
              L{a.level} {a.approver?.name ?? '未指定'}
            </Badge>
            {a.action === 'approve' && (
              <span className="text-muted-foreground">已通过</span>
            )}
            {a.action === 'reject' && (
              <span className="text-destructive">已驳回：{a.comment}</span>
            )}
          </div>
        ))}
        {isRejected && !approvals.some((a) => a.action === 'reject') && (
          <p className="text-sm text-destructive">项目已被驳回</p>
        )}
        {showButtons && (
          <div className="flex gap-2 pt-2">
            <Button onClick={approve} disabled={loading}>通过</Button>
            <Button variant="destructive" onClick={reject} disabled={loading}>驳回</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
