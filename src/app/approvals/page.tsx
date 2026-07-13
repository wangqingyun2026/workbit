'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ApprovalProgress } from '@/components/project/ApprovalProgress'
import { StateBadge } from '@/components/task/StateBadge'
import { GateDialog } from '@/components/ui/gate-dialog'
import { useToast } from '@/components/ui/toast'

/* ------------------------------------------------------------------ */
/*  类型                                                               */
/* ------------------------------------------------------------------ */

interface ReviewItem {
  type: 'project' | 'task'
  id: string
  title: string
  createdAt: string
  meta: {
    owner?: { id: string; name: string }
    assignee?: { id: string; name: string }
    productLine?: { name: string }
    project?: { id: string; name: string }
    priority?: string
    status?: string
    currentApprovalLevel?: number
  }
}

interface InitiatedProject {
  id: string
  name: string
  status: string
  createdAt: string
  owner?: { id: string; name: string }
  productLine?: { name: string }
  currentApprovalLevel?: number
  currentApprover?: { id: string } | null
  approvals?: any[]
}

interface InitiatedTask {
  id: string
  title: string
  status: string
  createdAt: string
  reviewer?: { id: string; name: string } | null
  project?: { id: string; name: string } | null
}

/* ------------------------------------------------------------------ */
/*  常量                                                               */
/* ------------------------------------------------------------------ */

const MODES = [
  { key: 'incoming', label: '待我审批' },
  { key: 'initiated', label: '我发起的' },
] as const

const SUBTYPES = [
  { key: 'all', label: '全部' },
  { key: 'project', label: '项目立项' },
  { key: 'task', label: '任务审核' },
] as const

type ModeKey = (typeof MODES)[number]['key']
type SubKey = (typeof SUBTYPES)[number]['key']

/* ------------------------------------------------------------------ */
/*  主内容组件（需要 Suspense 包裹以使用 useSearchParams）              */
/* ------------------------------------------------------------------ */

function ApprovalsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()

  /* ---- state ---- */
  const [items, setItems] = useState<ReviewItem[]>([])
  const [initiatedProjects, setInitiatedProjects] = useState<InitiatedProject[]>([])
  const [initiatedTasks, setInitiatedTasks] = useState<InitiatedTask[]>([])
  const [loading, setLoading] = useState(true)
  const [counts, setCounts] = useState<Record<string, number>>({ incoming: 0, initiated: 0 })

  const [mode, setMode] = useState<ModeKey>(
    (searchParams.get('tab') as ModeKey) || 'incoming',
  )
  const [subtype, setSubtype] = useState<SubKey>(
    (searchParams.get('type') as SubKey) || 'all',
  )

  /* ---- 就地审批弹窗 ---- */
  const [approvalTarget, setApprovalTarget] = useState<ReviewItem | null>(null)
  const [approvalLoading, setApprovalLoading] = useState(false)

  /* ---- 加载数据 ---- */
  const load = useCallback(async (m: ModeKey, s: SubKey) => {
    setLoading(true)
    try {
      if (m === 'incoming') {
        const url =
          s === 'all'
            ? '/api/v1/dashboard/review-queue'
            : `/api/v1/dashboard/review-queue?type=${s}`
        const res = await fetch(url)
        const json = await res.json()
        setItems(json.data?.list || json.data || [])
      } else {
        const url =
          s === 'all'
            ? '/api/v1/dashboard/my-initiated'
            : `/api/v1/dashboard/my-initiated?type=${s}`
        const res = await fetch(url)
        const json = await res.json()
        setInitiatedProjects(json.data?.projects || [])
        setInitiatedTasks(json.data?.tasks || [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  /* ---- 加载计数 ---- */
  const loadCounts = useCallback(async () => {
    try {
      const [incomingRes, initiatedRes] = await Promise.all([
        fetch('/api/v1/dashboard/review-queue').then((r) => r.json()),
        fetch('/api/v1/dashboard/my-initiated').then((r) => r.json()),
      ])
      const incoming = incomingRes.data?.list?.length ?? incomingRes.data?.length ?? 0
      const initiated =
        (initiatedRes.data?.projects?.length ?? 0) +
        (initiatedRes.data?.tasks?.length ?? 0)
      setCounts({ incoming, initiated })
    } catch {
      // 静默
    }
  }, [])

  useEffect(() => {
    load(mode, subtype)
    loadCounts()
  }, [mode, subtype, load, loadCounts])

  /* ---- URL 同步 ---- */
  function pushState(m: ModeKey, s: SubKey) {
    const params = new URLSearchParams()
    if (m !== 'incoming') params.set('tab', m)
    if (s !== 'all') params.set('type', s)
    router.replace(`/approvals${params.toString() ? `?${params}` : ''}`, {
      scroll: false,
    })
  }

  function handleMode(m: ModeKey) {
    setMode(m)
    setSubtype('all')
    pushState(m, 'all')
  }

  function handleSub(s: SubKey) {
    setSubtype(s)
    pushState(mode, s)
  }

  /* ---- 辅助 ---- */
  function getMetaInfo(item: ReviewItem): string {
    if (item.type === 'project') {
      const parts: string[] = []
      if (item.meta.owner?.name) parts.push(item.meta.owner.name)
      if (item.meta.productLine?.name) parts.push(item.meta.productLine.name)
      return parts.join(' · ')
    }
    const parts: string[] = []
    if (item.meta.assignee?.name) parts.push(item.meta.assignee.name)
    if (item.meta.project?.name) parts.push(item.meta.project.name)
    return parts.join(' · ')
  }

  /* ---- 就地审批：通过 ---- */
  async function handleInlineApprove() {
    if (!approvalTarget) return
    setApprovalLoading(true)
    try {
      const isProject = approvalTarget.type === 'project'
      const url = isProject
        ? `/api/v1/projects/${approvalTarget.id}/approval`
        : `/api/v1/tasks/${approvalTarget.id}/approve`
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isProject ? { action: 'approve' } : {}),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '已通过')
        setApprovalTarget(null)
        load(mode, subtype)
        loadCounts()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setApprovalLoading(false)
    }
  }

  /* ---- 就地审批：驳回 ---- */
  async function handleInlineReject(values: Record<string, string>) {
    if (!approvalTarget) return
    setApprovalLoading(true)
    try {
      const isProject = approvalTarget.type === 'project'
      const url = isProject
        ? `/api/v1/projects/${approvalTarget.id}/approval`
        : `/api/v1/tasks/${approvalTarget.id}/reject`
      const body: Record<string, unknown> = { comment: values.comment }
      if (isProject) body.action = 'reject'
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '已驳回')
        setApprovalTarget(null)
        load(mode, subtype)
        loadCounts()
      } else {
        toast('error', json.message || '操作失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setApprovalLoading(false)
    }
  }

  /* ---- 渲染 ---- */
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-foreground">审批中心</h1>

      {/* 顶层 Tab：待我审批 / 我发起的（带计数 Badge） */}
      <div className="flex gap-2 border-b border-border">
        {MODES.map((m) => {
          const count = counts[m.key] ?? 0
          return (
            <button
              key={m.key}
              onClick={() => handleMode(m.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
                mode === m.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {m.label}
              {count > 0 && (
                <Badge
                  variant={mode === m.key ? 'default' : 'secondary'}
                  className="text-[10px] h-4 px-1 min-w-[16px] flex items-center justify-center"
                >
                  {count}
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      {/* 子 Tab：全部 / 项目立项 / 任务审核 */}
      <div className="flex gap-2">
        {SUBTYPES.map((s) => (
          <Button
            key={s.key}
            variant={subtype === s.key ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleSub(s.key)}
          >
            {s.label}
          </Button>
        ))}
      </div>

      {/* 列表 */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              加载中...
            </CardContent>
          </Card>
        ) : mode === 'incoming' ? (
          items.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                暂无待审批项
              </CardContent>
            </Card>
          ) : (
            items.map((item) => (
              <Card key={`${item.type}-${item.id}`}>
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Badge
                      variant={item.type === 'project' ? 'default' : 'secondary'}
                    >
                      {item.type === 'project' ? '项目' : '任务'}
                    </Badge>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{item.title}</div>
                      <div className="text-sm text-muted-foreground truncate">
                        {getMetaInfo(item)}
                        {' · '}
                        {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  {/* 就地审批按钮组 */}
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={async () => {
                        setApprovalTarget(item)
                        // 如果是 task 且状态为 pending_approval，直接用 approve 端点
                        if (item.type === 'task') {
                          await handleInlineApprove()
                        }
                        // project 需要让用户先看到弹窗再确认（下面 handleInlineApprove 已处理）
                        if (item.type === 'project') {
                          // 直接通过
                          handleInlineApprove()
                        }
                      }}
                    >
                      通过
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => setApprovalTarget(item)}
                    >
                      驳回
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )
        ) : (
          <>
            {/* 我发起的 - 项目立项（三级审批进度） */}
            {(subtype === 'all' || subtype === 'project') &&
              (initiatedProjects.length === 0 ? (
                subtype === 'project' && (
                  <Card>
                    <CardContent className="py-8 text-center text-muted-foreground">
                      无发起的项目审批
                    </CardContent>
                  </Card>
                )
              ) : (
                initiatedProjects.map((p) => (
                  <Card key={p.id}>
                    <CardContent className="py-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <div className="font-medium truncate">{p.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {p.owner?.name}
                            {p.productLine?.name ? ` · ${p.productLine.name}` : ''}
                            {' · '}
                            {new Date(p.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        <Badge
                          variant={p.status === 'rejected' ? 'destructive' : 'default'}
                          className="shrink-0 ml-3"
                        >
                          {p.status === 'rejected' ? '已驳回' : '审批中'}
                        </Badge>
                      </div>
                      <ApprovalProgress
                        projectId={p.id}
                        projectStatus={p.status}
                        approvals={p.approvals || []}
                        currentApprovalLevel={p.currentApprovalLevel ?? null}
                        currentApproverId={p.currentApprover?.id ?? null}
                      />
                    </CardContent>
                  </Card>
                ))
              ))}

            {/* 我发起的 - 任务审核 */}
            {(subtype === 'all' || subtype === 'task') &&
              (initiatedTasks.length === 0 ? (
                subtype === 'task' && (
                  <Card>
                    <CardContent className="py-8 text-center text-muted-foreground">
                      暂无发起的任务审核
                    </CardContent>
                  </Card>
                )
              ) : (
                initiatedTasks.map((t) => (
                  <Card key={t.id}>
                    <CardContent className="flex items-center justify-between py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <Badge variant="secondary">任务</Badge>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{t.title}</div>
                          <div className="text-sm text-muted-foreground truncate">
                            {t.reviewer?.name ? `审核人：${t.reviewer.name}` : '无审核人'}
                            {t.project?.name ? ` · ${t.project.name}` : ''}
                            {' · '}
                            {new Date(t.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-3 shrink-0">
                        <StateBadge status={t.status} />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => router.push(`/tasks/${t.id}`)}
                        >
                          查看
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ))}
          </>
        )}
      </div>

      {/* 驳回弹窗 */}
      <GateDialog
        open={approvalTarget !== null}
        title={`驳回${approvalTarget?.type === 'project' ? '项目' : '任务'}`}
        fields={[{ name: 'comment', label: '驳回原因', required: true }]}
        confirmLabel="确认驳回"
        confirmVariant="destructive"
        loading={approvalLoading}
        onConfirm={handleInlineReject}
        onCancel={() => setApprovalTarget(null)}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Page 入口（Suspense 包裹）                                         */
/* ------------------------------------------------------------------ */

export default function ApprovalsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-foreground mb-4">审批中心</h1>
          <div className="text-muted-foreground">加载中...</div>
        </div>
      }
    >
      <ApprovalsContent />
    </Suspense>
  )
}
