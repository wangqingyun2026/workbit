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
import { Check, X } from 'lucide-react'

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
  approvals?: { id?: string; approver?: { id: string; name: string }; level: number; action: string; comment?: string | null }[]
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
  const [approvalAction, setApprovalAction] = useState<'approve' | 'reject'>('approve')
  const [approvalLoading, setApprovalLoading] = useState(false)

  /* ---- 批量审批 ---- */
  const [batchSet, setBatchSet] = useState<Set<string>>(new Set())
  const [batchLoading, setBatchLoading] = useState(false)
  const [batchDialogOpen, setBatchDialogOpen] = useState(false)
  const [batchAction, setBatchAction] = useState<'approve' | 'reject'>('approve')

  /* ---- 高级筛选 ---- */
  const [filterOpen, setFilterOpen] = useState(false)
  const [filterInitiatorId, setFilterInitiatorId] = useState(searchParams.get('initiatorId') || '')
  const [filterStartDate, setFilterStartDate] = useState(searchParams.get('startDate') || '')
  const [filterEndDate, setFilterEndDate] = useState(searchParams.get('endDate') || '')

  function toggleBatchItem(key: string) {
    setBatchSet(prev => {
      const next = new Set(prev)
      if (next.has(key)) { next.delete(key) } else { next.add(key) }
      return next
    })
  }

  async function handleBatchAction() {
    setBatchLoading(true)
    const targets = items.filter(i => batchSet.has(`${i.type}-${i.id}`))
    let successCount = 0
    let failCount = 0
    for (const item of targets) {
      try {
        const isProject = item.type === 'project'
        const url = isProject
          ? `/api/v1/projects/${item.id}/approval`
          : `/api/v1/tasks/${item.id}/${batchAction === 'approve' ? 'approve' : 'reject'}`
        const body: Record<string, unknown> = batchAction === 'approve'
          ? (isProject ? { action: 'approve' } : {})
          : { comment: '批量操作', ...(isProject ? { action: 'reject' } : {}) }
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        const resJson = await res.json()
        if (resJson.code === 0) { successCount++ } else { failCount++ }
      } catch { failCount++ }
    }
    setBatchLoading(false)
    setBatchDialogOpen(false)
    setBatchSet(new Set())
    if (failCount === 0) {
      toast("success", `${successCount} items done`)
    } else {
      toast("warning", `${successCount} ok / ${failCount} failed`, "Some items could not be processed")
    }
    load(mode, subtype)
    loadCounts()
  }

  function buildFilteredUrl(base: string): string {
    const params = new URLSearchParams()
    if (filterInitiatorId) params.set('initiatorId', filterInitiatorId)
    if (filterStartDate) params.set('startDate', filterStartDate)
    if (filterEndDate) params.set('endDate', filterEndDate)
    const qs = params.toString()
    return qs ? `${base}${base.includes('?') ? '&' : '?'}${qs}` : base
  }

  function applyFilter() {
    setFilterOpen(false)
    load(mode, subtype)
    const params = new URLSearchParams()
    if (mode !== 'incoming') params.set('tab', mode)
    if (subtype !== 'all') params.set('type', subtype)
    if (filterInitiatorId) params.set('initiatorId', filterInitiatorId)
    if (filterStartDate) params.set('startDate', filterStartDate)
    if (filterEndDate) params.set('endDate', filterEndDate)
    router.replace(`/approvals${params.toString() ? `?${params}` : ''}`, { scroll: false })
  }

  /* ---- 加载数据 ---- */
  const load = useCallback(async (m: ModeKey, s: SubKey) => {
    setLoading(true)
    try {
      if (m === 'incoming') {
        const base =
          s === 'all'
            ? '/api/v1/dashboard/review-queue'
            : `/api/v1/dashboard/review-queue?type=${s}`
        const res = await fetch(buildFilteredUrl(base))
        const json = await res.json()
        setItems(json.data?.list || json.data || [])
      } else {
        const base =
          s === 'all'
            ? '/api/v1/dashboard/my-initiated'
            : `/api/v1/dashboard/my-initiated?type=${s}`
        const res = await fetch(buildFilteredUrl(base))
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
  async function handleInlineApprove(item?: ReviewItem) {
    const target = item || approvalTarget
    if (!target || target.type !== 'task') return
    setApprovalLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${target.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">审批中心</h1>
          <p className="text-sm text-muted-foreground mt-0.5">项目立项三级审批 + 任务审核，责任链路全程留痕</p>
        </div>
        <button onClick={() => setFilterOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-muted-foreground border border-border rounded-lg hover:bg-accent transition-colors">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          高级筛选
        </button>
      </div>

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

      {/* 批量操作栏（仅待我审批） */}
      {mode === 'incoming' && batchSet.size > 0 && (
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-accent/50 border border-primary/30">
          <span className="text-sm">
            已选 <b className="font-mono text-primary">{batchSet.size}</b> 项
          </span>
          <div className="flex gap-2">
            <button onClick={() => { setBatchAction('reject'); setBatchDialogOpen(true) }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors">
              <X size={14} />批量驳回
            </button>
            <button onClick={() => { setBatchAction('approve'); setBatchDialogOpen(true) }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white rounded-lg bg-primary hover:bg-primary/90 transition-colors">
              <Check size={14} />批量通过
            </button>
          </div>
        </div>
      )}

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
                    {/* 批量选择框 */}
                    <label className="flex items-center flex-shrink-0">
                      <input type="checkbox"
                        checked={batchSet.has(`${item.type}-${item.id}`)}
                        onChange={() => toggleBatchItem(`${item.type}-${item.id}`)}
                        className="rounded bg-background border-input text-primary focus:ring-primary" />
                    </label>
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
                      onClick={() => {
                        setApprovalTarget(item)
                        setApprovalAction('approve')
                        // Task approve needs no dialog — do it inline
                        if (item.type === 'task') {
                          handleInlineApprove(item)
                        }
                      }}
                    >
                      通过
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        setApprovalTarget(item)
                        setApprovalAction('reject')
                      }}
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
        open={approvalTarget !== null && approvalAction === 'reject'}
        title={`驳回${approvalTarget?.type === 'project' ? '项目' : '任务'}`}
        fields={[{ name: 'comment', label: '驳回原因', required: true }]}
        confirmLabel="确认驳回"
        confirmVariant="destructive"
        loading={approvalLoading}
        onConfirm={handleInlineReject}
        onCancel={() => setApprovalTarget(null)}
      />

      {/* Project approve dialog (optional comment) */}
      <GateDialog
        open={approvalTarget !== null && approvalAction === 'approve' && approvalTarget?.type === 'project'}
        title="通过项目审批"
        fields={[{ name: 'comment', label: '审批意见（选填）', required: false }]}
        confirmLabel="确认通过"
        confirmVariant="default"
        loading={approvalLoading}
        onConfirm={async (values) => {
          if (!approvalTarget) return
          setApprovalLoading(true)
          try {
            const res = await fetch(`/api/v1/projects/${approvalTarget.id}/approval`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'approve', comment: values.comment || undefined }),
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
        }}
        onCancel={() => setApprovalTarget(null)}
      />

      {/* 批量操作确认弹窗 */}
      {batchDialogOpen && (
        <>
          <div className="fixed inset-0 z-[1200] bg-black/60" onClick={() => setBatchDialogOpen(false)} />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-sm p-6">
              <h3 className="text-lg font-semibold text-foreground mb-2">
                {batchAction === 'approve' ? '批量通过' : '批量驳回'}
              </h3>
              <p className="text-sm text-muted-foreground mb-5">
                {batchAction === 'approve'
                  ? `确认对已选的 ${batchSet.size} 项逐一执行通过操作？`
                  : `确认对已选的 ${batchSet.size} 项逐一执行驳回操作？`}
              </p>
              <div className="flex justify-end gap-3">
                <button onClick={() => setBatchDialogOpen(false)}
                  className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  取消
                </button>
                <button onClick={handleBatchAction} disabled={batchLoading}
                  className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-all disabled:opacity-50 ${
                    batchAction === 'approve'
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600'
                      : 'bg-destructive hover:bg-destructive/90'
                  }`}>
                  {batchLoading ? '处理中...' : batchAction === 'approve' ? '确认通过' : '确认驳回'}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 高级筛选弹窗 */}
      {filterOpen && (
        <>
          <div className="fixed inset-0 z-[1200] bg-black/60" onClick={() => setFilterOpen(false)} />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">高级筛选</h3>
                <button onClick={() => setFilterOpen(false)} className="text-muted-foreground hover:text-foreground">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">发起人 ID</label>
                  <input type="text" value={filterInitiatorId} onChange={e => setFilterInitiatorId(e.target.value)}
                    placeholder="输入用户 ID"
                    className="w-full px-3 py-2 text-sm bg-background border border-input rounded-lg focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">提交时间（起）</label>
                  <input type="date" value={filterStartDate} onChange={e => setFilterStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-background border border-input rounded-lg focus:outline-none focus:border-primary" />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1.5">提交时间（止）</label>
                  <input type="date" value={filterEndDate} onChange={e => setFilterEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-background border border-input rounded-lg focus:outline-none focus:border-primary" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <button onClick={() => { setFilterInitiatorId(''); setFilterStartDate(''); setFilterEndDate(''); setFilterOpen(false); load(mode, subtype) }}
                  className="px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  清除
                </button>
                <button onClick={applyFilter}
                  className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
                  应用
                </button>
              </div>
            </div>
          </div>
        </>
      )}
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
