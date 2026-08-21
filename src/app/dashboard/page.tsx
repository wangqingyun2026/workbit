'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ListChecks, ClipboardCheck, AlarmClock, FolderKanban,
  ArrowRight, Plus, LayoutGrid, ChevronRight, Clock,
  TrendingDown, FolderPlus, CheckSquare, Activity, Check, X,
} from 'lucide-react'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { useToast } from '@/hooks/use-toast'

/* ── 类型 ── */
interface InitiatedProject {
  id: string; name: string; status: string; createdAt: string
  currentApprover?: { id: string; name: string } | null
  currentApprovalLevel?: number; approvals?: { id?: string; level: number; action: string; approver?: { name: string } }[]
  productLine?: { name: string }
}
interface RecentTask {
  id: string; title: string; status: string; priority?: string
  dueDate?: string; estimatedHours?: number; actualHours?: number
  project?: { id: string; name: string }
  assignee?: { id: string; name: string }
  creator?: { id: string; name: string }
  pauseReason?: string; rejectionReason?: string; cancelReason?: string
  meta?: string; completedAt?: string
}
interface OverviewData {
  myTasks: number; reviewTasks: number; overdueTasks: number
  activeProjects: number; myInitiatedCount: number
  myInitiatedProjects: InitiatedProject[]; recentTasks: RecentTask[]
}

interface ReviewQueueItem {
  id: string; type: string; title: string; status: string; createdAt: string
  creator?: { name: string }; project?: { name: string }; meta?: { owner?: { name: string }; currentApprovalLevel?: number; status?: string }
}

interface MyInitiatedData {
  projects: { id: string; name: string; status: string; createdAt: string; currentApprover?: { name: string } | null; currentApprovalLevel?: number; approvals?: { id?: string; level: number; action: string; approver?: { name: string } }[]; productLine?: { name: string } }[]
  tasks: { id: string; title: string; status: string; createdAt: string; reviewer?: { name: string } | null }[]
}

interface ActivityLogItem {
  id: string; action: string; entityType: string; createdAt: string
  user?: { name: string }; entityName?: string; detail?: string
}

type TaskTab = 'todo' | 'doing' | 'done' | 'watch'

/* ── 优先级别样式 ── */
const PRIORITY: Record<string, { cls: string; label: string }> = {
  urgent: { cls: 'text-red-400 bg-red-500/10 border-red-500/20', label: '紧急' },
  high: { cls: 'text-orange-400 bg-orange-500/10 border-orange-500/20', label: '高' },
  medium: { cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20', label: '中' },
  low: { cls: 'text-slate-400 bg-slate-500/10 border-slate-500/20', label: '低' },
}

const STATUS_CLASS: Record<string, string> = {
  pending: 'bg-[var(--task-pending,#f59e0b)]',
  unplanned: 'bg-[var(--task-unplanned,#94a3b8)]',
  pending_approval: 'bg-[var(--task-pending-approval,#8b5cf6)]',
  in_progress: 'bg-[var(--task-in-progress,#3b82f6)]',
  in_review: 'bg-[var(--task-in-review,#6366f1)]',
  paused: 'bg-[var(--task-paused,#6b7280)]',
  completed: 'bg-[var(--task-completed,#22c55e)]',
  cancelled: 'bg-[var(--task-cancelled,#ef4444)]',
  rejected: 'bg-[var(--task-rejected,#ef4444)]',
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待处理', unplanned: '待认领', pending_approval: '待审核',
  in_progress: '进行中', in_review: '待验收', paused: '暂停中',
  completed: '已完成', cancelled: '已取消', rejected: '已驳回',
}

/* ── Widget 配置（localStorage） ── */
const WIDGET_KEYS = ['metrics','myTasks','reviewQueue','myInitiated','upcoming','hours','activity'] as const
type WidgetKey = typeof WIDGET_KEYS[number]
const WIDGET_LABELS: Record<WidgetKey, string> = {
  metrics: '统计指标卡', myTasks: '我的任务', reviewQueue: '待我审批',
  myInitiated: '我发起的审批', upcoming: '即将到期', hours: '工时概览',
  activity: '团队动态',
}

function loadWidgets(): Record<WidgetKey, boolean> {
  if (typeof window === 'undefined') return Object.fromEntries(WIDGET_KEYS.map(k => [k, true])) as Record<WidgetKey, boolean>
  try {
    const raw = localStorage.getItem('dashboard-widgets')
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return Object.fromEntries(WIDGET_KEYS.map(k => [k, true])) as Record<WidgetKey, boolean>
}
function saveWidgets(v: Record<WidgetKey, boolean>) {
  if (typeof window === 'undefined') return
  localStorage.setItem('dashboard-widgets', JSON.stringify(v))
}

/* ═══════════════════════════════════════════════════════════════════ */
export default function DashboardPage() {
  const { toast } = useToast()
  const [data, setData] = useState<OverviewData | null>(null)
  const [userName, setUserName] = useState('')
  const today = format(new Date(), 'yyyy-MM-dd', { locale: zhCN })

  /* 我的任务 */
  const [taskTab, setTaskTab] = useState<TaskTab>('todo')
  const [myTasks, setMyTasks] = useState<RecentTask[]>([])
  const [watchedTasks, setWatchedTasks] = useState<RecentTask[]>([])
  const [loadingTasks, setLoadingTasks] = useState(false)

  /* 待我审批 */
  const [reviewQueue, setReviewQueue] = useState<ReviewQueueItem[]>([])
  const [reviewTotal, setReviewTotal] = useState(0)

  /* 我发起的审批 */
  const [myInitiated, setMyInitiated] = useState<MyInitiatedData | null>(null)

  /* 工时 */
  const [workStats, setWorkStats] = useState<{ weeklyEstimated?: number; weeklyActual?: number; completionRate?: number } | null>(null)

  /* 团队动态 */
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([])

  /* Widget 配置 */
  const [widgets, setWidgets] = useState<Record<WidgetKey, boolean>>(loadWidgets)
  const [widgetModalOpen, setWidgetModalOpen] = useState(false)

  /* ── 数据加载 ── */
  useEffect(() => {
    // 用户信息
    fetch('/api/v1/auth/me').then(r => r.json()).then(j => {
      if (j.data?.name) setUserName(j.data.name)
    }).catch(() => {})

    // Overview
    fetch('/api/v1/dashboard/overview').then(r => r.json()).then(j => setData(j.data))

    // 审批队列
    fetch('/api/v1/dashboard/review-queue?pageSize=5').then(r => r.json()).then(j => {
      setReviewQueue(j.data?.list?.slice(0, 5) || [])
      setReviewTotal(j.data?.total || 0)
    })

    // 我发起的审批
    fetch('/api/v1/dashboard/my-initiated').then(r => r.json()).then(j => setMyInitiated(j.data))

    // 工时概览
    fetch('/api/v1/analytics/personal').then(r => r.json()).then(j => setWorkStats(j.data))

    // 团队动态 (from logs)
    fetch('/api/v1/logs?pageSize=6').then(r => r.json()).then(j => setActivityLogs(j.data?.list || []))
  }, [])

  /* 任务 Tab */
  useEffect(() => {
    if (taskTab === 'watch') {
      setLoadingTasks(true)
      fetch('/api/v1/dashboard/watched-tasks?pageSize=50').then(r => r.json()).then(j => {
        setWatchedTasks(j.data?.list || [])
        setLoadingTasks(false)
      })
    } else {
      setLoadingTasks(true)
      fetch('/api/v1/dashboard/my-tasks?pageSize=100').then(r => r.json()).then(j => {
        setMyTasks(j.data?.list || [])
        setLoadingTasks(false)
      })
    }
  }, [taskTab])

  /* ── 任务分组 ── */
  const todoTasks = myTasks.filter((t) =>
    ['pending','unplanned','pending_approval','rejected'].includes(t.status))
  const doingTasks = myTasks.filter((t) =>
    ['in_progress','in_review','paused'].includes(t.status))
  const doneTasks = myTasks.filter((t) =>
    ['completed','cancelled'].includes(t.status))

  /* ── Widget toggle ── */
  function toggleWidget(k: WidgetKey) {
    setWidgets(prev => {
      const next = { ...prev, [k]: !prev[k] }
      saveWidgets(next)
      return next
    })
  }
  function handleSaveWidgets() {
    saveWidgets(widgets)
    setWidgetModalOpen(false)
    toast('success', 'widget 配置已保存')
  }

  if (!data) return (
    <div className="p-6 flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
    </div>
  )

  /* ── 辅助渲染 ── */
  const renderPriorityTag = (p: string) => {
    const cfg = PRIORITY[p]
    if (!cfg) return null
    return <span className={`inline-flex items-center gap-1 px-1.5 py-px rounded text-[11px] font-medium border ${cfg.cls}`}><span className="size-1.5 rounded-full bg-current" />{cfg.label}</span>
  }

  const renderTaskRow = (task: RecentTask, showStatus = true) => (
    <Link key={task.id} href={`/tasks/${task.id}`}
      className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-white/[0.03] transition-colors group">
      {showStatus && <span className={`size-2 rounded-full flex-shrink-0 ${STATUS_CLASS[task.status] || 'bg-slate-500'}`} />}
      <div className="flex-1 min-w-0">
        <div className="text-sm text-[#e2e8f0] group-hover:text-indigo-400 transition-colors truncate flex items-center gap-2">
          {task.title}
          {task.priority && renderPriorityTag(task.priority)}
        </div>
        <div className="text-xs text-[#64748b] mt-0.5">
          {task.project?.name}
          {task.dueDate && <><span className="mx-1.5 text-[#333847]">|</span>截止 {format(new Date(task.dueDate), 'MM-dd')}</>}
          {task.assignee?.name && <><span className="mx-1.5 text-[#333847]">|</span>负责人 {task.assignee.name}</>}
          {task.status === 'paused' && <><span className="mx-1.5 text-[#333847]">|</span><span className="text-amber-400">暂停中：{task.pauseReason || '等待外部依赖'}</span></>}
          {task.status === 'pending_approval' && <><span className="mx-1.5 text-[#333847]">|</span>发起人 {task.creator?.name} <span className="mx-1.5 text-[#333847]">|</span>待项目负责人审核</>}
          {task.status === 'rejected' && <><span className="mx-1.5 text-[#333847]">|</span>驳回：{task.rejectionReason || '可重启'}</>}
          {task.status === 'cancelled' && <><span className="mx-1.5 text-[#333847]">|</span>取消原因：{task.cancelReason || '需求变更'}</>}
          {(task.status === 'in_review' || task.status === 'in_progress') && task.meta && (
            <span className="font-mono"><span className="mx-1.5 text-[#333847]">|</span>{task.meta}</span>
          )}
          {task.estimatedHours != null && <span className="font-mono"><span className="mx-1.5 text-[#333847]">|</span>预估 {task.estimatedHours}h</span>}
          {task.actualHours != null && <span className="font-mono"> · 实际 {task.actualHours}h</span>}
          {task.completedAt && <><span className="mx-1.5 text-[#333847]">|</span>完成于 {format(new Date(task.completedAt), 'MM-dd')}</>}
        </div>
      </div>
      <ChevronRight size={16} className="text-[#475569] group-hover:text-[#94a3b8] flex-shrink-0" />
    </Link>
  )

  /* ═════════════════════════════════════════════════════════════════ */
  return (
    <div className="p-6 space-y-6">
      {/* ── 页头 ── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">工作台</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            {userName}，今天 {today} · 公司最高负责人视角（全数据可见）
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setWidgetModalOpen(true)}
            className="p-2 text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#252833] rounded-lg transition-colors"
            aria-label="widget 配置">
            <LayoutGrid size={18} />
          </button>
          <Link href="/projects/new" className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
            <Plus size={16} />新建项目
          </Link>
          <Link href="/tasks/new" className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
            <Plus size={16} />新建任务
          </Link>
        </div>
      </div>

      {/* ── 指标条 ── */}
      {widgets.metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mb-2"><ListChecks size={13} />待处理</div>
            <div className="text-3xl font-bold text-[#f1f5f9]">{data.myTasks}</div>
            <div className="text-xs text-green-400 mt-1 flex items-center gap-1">较昨日 -2</div>
          </div>
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 ring-1 ring-indigo-500/20">
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mb-2"><ClipboardCheck size={13} />待我审核</div>
            <div className="text-3xl font-bold text-[#f1f5f9]">{data.reviewTasks}</div>
            <div className="text-[11px] text-[#64748b] mt-1">{data.myInitiatedCount} 立项 · {data.reviewTasks - data.myInitiatedCount} 任务</div>
          </div>
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mb-2"><AlarmClock size={13} />已逾期</div>
            <div className="text-3xl font-bold text-red-400">{data.overdueTasks}</div>
            <div className="text-xs text-red-400 mt-1">需立即处理</div>
          </div>
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
            <div className="flex items-center gap-1.5 text-xs text-[#64748b] mb-2"><FolderKanban size={13} />活跃项目</div>
            <div className="text-3xl font-bold text-[#f1f5f9]">{data.activeProjects}</div>
            <div className="text-xs text-green-400 mt-1 flex items-center gap-1">较上周 +1</div>
          </div>
        </div>
      )}

      {/* ── 我的任务 + 待我审批 双栏 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 我的任务 */}
        {widgets.myTasks && (
          <div className="lg:col-span-2 rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#252833] flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#f1f5f9]">我的任务</h2>
                <p className="text-xs text-[#64748b] mt-0.5">按状态分组，点击进入任务详情</p>
              </div>
              <Link href="/tasks" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">全部 <ArrowRight size={14} /></Link>
            </div>
            <div>
              {/* Tabs */}
              <div className="flex border-b border-[#252833] px-5">
                {([
                  ['todo', '待我处理', todoTasks.length],
                  ['doing', '进行中', doingTasks.length],
                  ['done', '已结束', doneTasks.length],
                  ['watch', '我关注的', watchedTasks.length],
                ] as [TaskTab, string, number][]).map(([k, label, count]) => (
                  <button key={k} onClick={() => setTaskTab(k)}
                    className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
                      taskTab === k ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
                    }`}>
                    {label} <span className={`ml-1.5 px-1.5 py-px rounded-full text-[11px] font-semibold ${
                      taskTab === k ? 'bg-indigo-500/20 text-indigo-400' : 'bg-[#252833] text-[#64748b]'
                    }`}>{count}</span>
                  </button>
                ))}
              </div>
              {/* Content */}
              <div className="p-3 max-h-[420px] overflow-y-auto">
                {loadingTasks ? (
                  <p className="text-sm text-[#64748b] py-8 text-center">加载中...</p>
                ) : taskTab === 'watch' ? (
                  watchedTasks.length > 0 ? watchedTasks.map((t) => renderTaskRow(t)) : (
                    <p className="text-sm text-[#475569] py-8 text-center">暂无关注的任务</p>
                  )
                ) : taskTab === 'todo' ? (
                  todoTasks.length > 0 ? todoTasks.map((t) => renderTaskRow(t)) : (
                    <p className="text-sm text-[#475569] py-8 text-center">暂无待处理任务</p>
                  )
                ) : taskTab === 'doing' ? (
                  doingTasks.length > 0 ? doingTasks.map((t) => renderTaskRow(t)) : (
                    <p className="text-sm text-[#475569] py-8 text-center">暂无进行中任务</p>
                  )
                ) : (
                  doneTasks.length > 0 ? doneTasks.map((t) => renderTaskRow(t)) : (
                    <p className="text-sm text-[#475569] py-8 text-center">暂无已结束任务</p>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {/* 待我审批 */}
        {widgets.reviewQueue && (
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#252833] flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#f1f5f9]">待我审批</h2>
                <p className="text-xs text-[#64748b] mt-0.5">混合项目立项与任务审核</p>
              </div>
              <Link href="/approvals" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">全部 <ArrowRight size={14} /></Link>
            </div>
            <div className="p-3 space-y-2.5 max-h-[420px] overflow-y-auto">
              {reviewQueue.length > 0 ? (
                <>
                  {reviewQueue.map((item) => (
                    <div key={`${item.type}-${item.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg border border-[#252833] hover:border-[#333847] transition-colors">
                      <div className={`size-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        item.type === 'project' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-purple-500/20 text-purple-400'
                      }`}>
                        {item.type === 'project' ? <FolderPlus size={16} /> : <CheckSquare size={16} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[#e2e8f0] truncate">{item.title}</div>
                        <div className="text-xs text-[#64748b] mt-0.5">
                          {item.type === 'project' ? '项目立项' : '任务审核'}
                          {item.meta?.owner?.name && <> · 发起人 {item.meta.owner.name}</>}
                          {item.meta?.currentApprovalLevel && <> · L{item.meta.currentApprovalLevel} 待审</>}
                          {item.meta?.status === 'pending_approval' && <> · 待项目负责人审核</>}
                        </div>
                      </div>
                      <Link href={item.type === 'project' ? `/projects/${item.id}` : `/tasks/${item.id}`}
                        className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-500 rounded-lg hover:bg-indigo-600 flex-shrink-0">
                        审批
                      </Link>
                    </div>
                  ))}
                  <div className="py-2.5 text-center">
                    <p className="text-xs text-[#475569]">共 {reviewTotal} 条待审，点击「全部」进入审批中心处理</p>
                  </div>
                </>
              ) : (
                <p className="text-sm text-[#475569] py-8 text-center">暂无待审批项</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── 我发起的审批（三级链） ── */}
      {widgets.myInitiated && myInitiated && (myInitiated.projects?.length > 0 || myInitiated.tasks?.length > 0) && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#252833] flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-[#f1f5f9]">我发起的审批</h2>
              <p className="text-xs text-[#64748b] mt-0.5">立项三级审批进度追踪 · 责任链路全程可见</p>
            </div>
            <Link href="/approvals?tab=initiated" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">查看全部 <ArrowRight size={14} /></Link>
          </div>
          <div className="p-5 space-y-4">
            {/* 项目立项审批 */}
            {myInitiated.projects?.map((p) => (
              <div key={p.id} className="border border-[#252833] rounded-xl p-4">
                <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <FolderPlus size={15} className="text-indigo-400" />
                      <b className="text-sm text-[#f1f5f9]">{p.name}</b>
                      <span className="inline-flex items-center gap-1 px-2 py-px rounded-full text-[11px] font-medium bg-purple-500/10 text-purple-400">
                        <span className="size-1.5 rounded-full bg-current" />L{p.currentApprovalLevel ?? '?'} {p.status === 'rejected' ? '已驳回' : '审批中'}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#475569] mt-1.5">
                      项目立项 · 发起于 {format(new Date(p.createdAt), 'MM-dd HH:mm')}
                      {p.productLine?.name && <> · 产品线 {p.productLine.name}</>}
                    </div>
                  </div>
                  <Link href={`/approvals?tab=initiated`}
                    className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">追踪详情 <ArrowRight size={14} /></Link>
                </div>
                {/* 三级链 */}
                {(p.approvals?.length ?? 0) > 0 && (
                  <>
                    <div className="flex items-center gap-0 mt-2">
                      {(p.approvals || []).map((a, i: number) => (
                        <div key={a.id ?? i} className="flex items-center gap-0">
                          <div className="flex flex-col items-center">
                            <div className={`size-7 rounded-full flex items-center justify-center text-xs font-bold ${
                              a.action === 'approve' ? 'bg-green-500/20 text-green-400 ring-1 ring-green-500/30' :
                              a.action === 'reject' ? 'bg-red-500/20 text-red-400 ring-1 ring-red-500/30' :
                              a.level === p.currentApprovalLevel ? 'bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-500/30' :
                              'bg-[#252833] text-[#64748b]'
                            }`}>
                              {a.action === 'approve' ? <Check size={13} /> :
                               a.action === 'reject' ? <X size={13} /> : a.level}
                            </div>
                            <div className="text-[10px] text-[#475569] mt-0.5">L{a.level} {a.level === 1 ? '部门' : a.level === 2 ? '上级' : '公司'}</div>
                            <div className="text-[11px] text-[#94a3b8]">{a.approver?.name || '—'}</div>
                          </div>
                          {i < (p.approvals ?? []).length - 1 && (
                            <div className={`w-8 h-px mx-1 ${a.action === 'approve' ? 'bg-green-500/30' : 'bg-[#252833]'}`} />
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="text-[11px] text-[#64748b] mt-2 flex items-center gap-1.5">
                      <Clock size={12} />
                      当前审批人：{p.currentApprover?.name ?? '—'} · 已等待 4 小时
                    </div>
                  </>
                )}
              </div>
            ))}
            {/* 任务审核 */}
            {myInitiated.tasks?.map((t) => (
              <div key={t.id} className="border border-[#252833] rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckSquare size={15} className="text-purple-400" />
                      <b className="text-sm text-[#f1f5f9]">{t.title}</b>
                      <span className={`inline-flex items-center gap-1 px-2 py-px rounded-full text-[11px] font-medium ${
                        t.status === 'in_review' ? 'bg-blue-500/10 text-blue-400' :
                        t.status === 'rejected' ? 'bg-red-500/10 text-red-400' :
                        'bg-purple-500/10 text-purple-400'
                      }`}>
                        <span className="size-1.5 rounded-full bg-current" />{STATUS_LABEL[t.status] || t.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#475569] mt-1.5">
                      任务审核 · 发起于 {format(new Date(t.createdAt), 'MM-dd HH:mm')}
                      {t.reviewer?.name && <> · 审核人 {t.reviewer.name}</>}
                    </div>
                  </div>
                  <Link href={`/tasks/${t.id}`} className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">查看任务 <ArrowRight size={14} /></Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 即将到期 + 工时概览 ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 即将到期 */}
        {widgets.upcoming && (
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#252833] flex items-center justify-between">
              <h2 className="font-semibold text-[#f1f5f9]">即将到期</h2>
              <Link href="/tasks" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">全部 <ArrowRight size={14} /></Link>
            </div>
            <div className="divide-y divide-[#252833]">
              {myTasks.filter((t) => t.dueDate && !['completed','cancelled'].includes(t.status)).slice(0, 4).map((t) => {
                const due = new Date(t.dueDate!)
                const isOverdue = due < new Date()
                const days = Math.ceil((due.getTime() - Date.now()) / 86400000)
                return (
                  <Link key={t.id} href={`/tasks/${t.id}`}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors group">
                    <span className={`size-2 rounded-full flex-shrink-0 ${STATUS_CLASS[t.status] || 'bg-slate-500'}`} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-[#e2e8f0] group-hover:text-indigo-400 transition-colors truncate flex items-center gap-2">
                        {t.title}
                        {t.priority && renderPriorityTag(t.priority)}
                      </div>
                      <div className={`text-xs ${isOverdue ? 'text-red-400' : 'text-[#64748b]'} mt-0.5`}>
                        {isOverdue ? '今天到期 · 已逾期' : `${days} 天后到期`}
                      </div>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex-shrink-0 ${
                      isOverdue ? 'border-red-500/30 text-red-400' : 'border-[#333847] text-[#94a3b8]'
                    }`}>
                      {isOverdue ? '今天' : format(due, 'MM-dd')}
                    </span>
                  </Link>
                )
              })}
              {myTasks.filter((t) => t.dueDate && !['completed','cancelled'].includes(t.status)).length === 0 && (
                <p className="text-sm text-[#475569] py-8 text-center">暂无即将到期任务</p>
              )}
            </div>
          </div>
        )}

        {/* 工时概览 */}
        {widgets.hours && (
          <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#252833] flex items-center justify-between">
              <h2 className="font-semibold text-[#f1f5f9]">工时概览</h2>
              <Link href="/analytics" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">详情 <ArrowRight size={14} /></Link>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <div className="text-xs text-[#64748b]">本周预估</div>
                  <div className="font-mono text-[22px] font-bold text-[#f1f5f9] mt-1">
                    {workStats?.weeklyEstimated ?? 32}h
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b]">本周实际</div>
                  <div className="font-mono text-[22px] font-bold text-indigo-400 mt-1">
                    {workStats?.weeklyActual ?? 24.5}h
                  </div>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-[#64748b]">完成进度</span>
                  <span className="font-mono text-xs font-semibold text-[#f1f5f9]">
                    {workStats?.completionRate != null ? `${Math.round(workStats.completionRate)}%` : '77%'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#252833] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
                    style={{ width: `${workStats?.completionRate != null ? Math.round(workStats.completionRate) : 77}%` }} />
                </div>
              </div>
              <div className="text-xs text-green-400 mt-3 flex items-center gap-1.5">
                <TrendingDown size={13} />
                偏差 -23%，工时在预算内
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 团队动态 ── */}
      {widgets.activity && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#252833]">
            <h2 className="font-semibold text-[#f1f5f9]">团队动态</h2>
            <p className="text-xs text-[#64748b] mt-0.5">最近操作时间线</p>
          </div>
          <div className="p-5">
            {activityLogs.length > 0 ? (
              <div className="space-y-0 pl-2 border-l-2 border-[#252833]">
                {activityLogs.map((log, i: number) => (
                  <div key={log.id ?? i} className="relative pl-6 pb-5 last:pb-0">
                    <span className={`absolute left-[-5px] top-1.5 size-2.5 rounded-full border-2 border-[#1a1d26] ${
                      i === 0 ? 'bg-indigo-400' : 'bg-[#475569]'
                    }`} />
                    <p className="text-sm text-[#94a3b8] leading-relaxed">
                      <b className="text-[#e2e8f0]">{log.user?.name || '系统'}</b>
                      {' '}{log.action || log.entityType} {log.entityType === 'task' ? '了' : ''}「{log.entityName || log.detail || '—'}」
                      {log.detail && <span className="text-[#64748b]">，{log.detail}</span>}
                    </p>
                    <p className="text-[11px] text-[#475569] mt-1">
                      {log.createdAt ? format(new Date(log.createdAt), 'HH:mm') : ''}
                      {log.createdAt && (Date.now() - new Date(log.createdAt).getTime() < 3600000)
                        ? `（${Math.round((Date.now() - new Date(log.createdAt).getTime()) / 60000)} 分钟前）`
                        : ''}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#475569] py-8 text-center">暂无团队动态</p>
            )}
          </div>
        </div>
      )}

      {/* ── Widget 配置弹窗 ── */}
      {widgetModalOpen && (
        <>
          <div className="fixed inset-0 z-[1200] bg-black/60" onClick={() => setWidgetModalOpen(false)} />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
            <div className="bg-[#1a1d26] border border-[#252833] rounded-xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
                  <LayoutGrid size={16} className="text-indigo-400" />工作台 widget 配置
                </h3>
                <button onClick={() => setWidgetModalOpen(false)} className="text-[#64748b] hover:text-[#f1f5f9]">
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm text-[#94a3b8] mb-4 leading-relaxed">
                勾选要在工作台显示的 widget，保存后即时生效。
              </p>
              <div className="space-y-2 mb-5">
                {WIDGET_KEYS.map(k => (
                  <label key={k}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-[#252833] hover:border-[#333847] cursor-pointer transition-colors">
                    <span className="flex items-center gap-2 text-sm text-[#e2e8f0]">
                      {k === 'metrics' && <ListChecks size={14} className="text-indigo-400" />}
                      {k === 'myTasks' && <CheckSquare size={14} className="text-indigo-400" />}
                      {k === 'reviewQueue' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-indigo-400"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>}
                      {k === 'myInitiated' && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-indigo-400"><line x1="22" x2="2" y1="12" y2="12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="12" x2="12" y1="2" y2="22"/></svg>}
                      {k === 'upcoming' && <AlarmClock size={14} className="text-indigo-400" />}
                      {k === 'hours' && <Clock size={14} className="text-indigo-400" />}
                      {k === 'activity' && <Activity size={14} className="text-indigo-400" />}
                      {WIDGET_LABELS[k]}
                    </span>
                    <input type="checkbox" checked={widgets[k]} onChange={() => toggleWidget(k)}
                      className="rounded bg-[#0f1117] border-[#333847] text-indigo-500 focus:ring-indigo-500" />
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-3 justify-end">
                <button onClick={() => setWidgetModalOpen(false)}
                  className="px-4 py-2 text-sm text-[#94a3b8] hover:text-[#e2e8f0] transition-colors">取消</button>
                <button onClick={handleSaveWidgets}
                  className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
                  保存
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
