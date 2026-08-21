'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, Columns, List, LayoutGrid } from 'lucide-react'
import { StateBadge } from '@/components/task/StateBadge'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'pending', label: '待处理' },
  { key: 'in_progress', label: '进行中' },
  { key: 'in_review', label: '待审核' },
  { key: 'completed', label: '已完成' },
]

const PRIORITY_TABS = [
  { key: '', label: '全部优先级' },
  { key: 'urgent', label: '紧急' },
  { key: 'high', label: '高' },
  { key: 'medium', label: '中' },
  { key: 'low', label: '低' },
]

export default function TasksPage() {
  const [tasks, setTasks] = useState<{ id: string; title: string; status: string; priority?: string; project?: { name: string }; assignee?: { name: string }; dueDate?: string; estimatedHours?: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (priority) params.set('priority', priority)
    if (search) params.set('search', search)
    params.set('pageSize', '50')
    fetch(`/api/v1/tasks?${params}`)
      .then(r => r.json()).then(json => {
        setTasks(json.data?.list || [])
        setLoading(false)
      })
  }, [status, priority, search])

  return (
    <div className="p-6 space-y-5">
      {/* Page Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">任务</h1>
          <p className="text-sm text-[#64748b] mt-0.5">管理所有项目中的任务，按状态和优先级筛选</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/tasks?view=board"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
            <LayoutGrid size={16} />看板视图
          </Link>
          <Link href="/tasks/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
            <Plus size={16} />新建任务
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 border-b border-[#252833]">
          {STATUS_TABS.map(t => (
            <button key={t.key} onClick={() => setStatus(t.key)}
              className={`px-3 py-2 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
                status === t.key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
              }`}>{t.label}</button>
          ))}
        </div>
        <select value={priority} onChange={e => setPriority(e.target.value)}
          className="px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0]">
          {PRIORITY_TABS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="搜索任务..." className="w-44 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500" />
        </div>
        {(status || priority || search) && (
          <button onClick={() => { setStatus(''); setPriority(''); setSearch('') }}
            className="text-xs text-indigo-400 hover:text-indigo-300">清空筛选</button>
        )}
      </div>

      {/* Task List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
        </div>
      ) : tasks.length > 0 ? (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          {tasks.map((task) => (
            <Link key={task.id} href={`/tasks/${task.id}`}
              className="flex items-center gap-4 px-4 py-3 border-b border-[#1e2130] last:border-b-0 hover:bg-white/[0.02] transition-colors group">
              <StateBadge status={task.status} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-[#e2e8f0] group-hover:text-indigo-400 transition-colors truncate">
                  {task.title}
                </div>
              </div>
              {task.priority && (
                <span className={`text-xs px-1.5 py-px rounded font-medium ${
                  task.priority === 'urgent' ? 'text-red-400 bg-red-500/10' :
                  task.priority === 'high' ? 'text-orange-400 bg-orange-500/10' :
                  task.priority === 'medium' ? 'text-yellow-400 bg-yellow-500/10' :
                  'text-slate-400 bg-slate-500/10'
                }`}>{task.priority}</span>
              )}
              <span className="text-xs text-[#64748b]">{task.assignee?.name || '未分配'}</span>
              <span className="text-xs text-[#64748b]">{task.project?.name}</span>
              <List size={14} className="text-[#475569] group-hover:text-[#94a3b8]" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-16 text-center">
          <Columns size={40} className="mx-auto text-[#333847] mb-4" />
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-2">暂无任务</h2>
          <p className="text-sm text-[#64748b] mb-5">创建一个新任务开始工作</p>
          <Link href="/tasks/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
            <Plus size={16} />新建任务
          </Link>
        </div>
      )}
    </div>
  )
}
