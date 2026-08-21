'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { GateDialog } from '@/components/ui/gate-dialog'
import { useToast } from '@/components/ui/toast'

interface ApprovalStep {
  id?: string
  level: number
  action: string | null
  comment?: string | null
  approver?: { id: string; name: string } | null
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
  const [showReject, setShowReject] = useState(false)
  const { toast } = useToast()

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

  if (!approvals || approvals.length === 0) return null

  async function approve() {
    if (loading) return
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '已通过')
        router.refresh()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setLoading(false)
    }
  }

  async function handleReject(values: Record<string, string>) {
    if (loading) return
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/approval`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', comment: values.comment }),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '已驳回')
        router.refresh()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setLoading(false)
      setShowReject(false)
    }
  }

  function getBadgeVariant(step: ApprovalStep) {
    if (step.action === 'approve') return 'secondary' as const
    if (step.action === 'reject') return 'destructive' as const
    if (currentApprovalLevel != null && step.level === currentApprovalLevel) return 'default' as const
    return 'outline' as const
  }

  return (
    <>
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
              {a.action === 'pending' && (
                <span className="text-muted-foreground">待审批</span>
              )}
            </div>
          ))}
          {isRejected && !approvals.some((a) => a.action === 'reject') && (
            <p className="text-sm text-destructive">项目已被驳回</p>
          )}
          {showButtons && (
            <div className="flex gap-2 pt-2">
              <Button onClick={approve} disabled={loading}>通过</Button>
              <Button variant="destructive" onClick={() => setShowReject(true)} disabled={loading}>驳回</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <GateDialog
        open={showReject}
        title="驳回项目"
        fields={[{ name: 'comment', label: '驳回原因', required: true }]}
        confirmLabel="确认驳回"
        confirmVariant="destructive"
        loading={loading}
        onConfirm={handleReject}
        onCancel={() => setShowReject(false)}
      />
    </>
  )
}
