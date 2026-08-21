'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Plus, Search, FolderOpen } from 'lucide-react'
import ProjectCard from '@/components/project/ProjectCard'

const STATUS_TABS = [
  { key: '', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'pending_approval', label: '待审批' },
  { key: 'completed', label: '已完成' },
  { key: 'archived', label: '已归档' },
]

export default function ProjectsPage() {
  const [projects, setProjects] = useState<{ id: string; name: string; status: string; description?: string; owner: { id: string; name: string; avatar?: string }; productLine?: { id: string; name: string } | null; _count: { members: number; tasks: number }; createdAt: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [search, setSearch] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (search) params.set('search', search)
    params.set('pageSize', '50')
    fetch(`/api/v1/projects?${params}`)
      .then(r => r.json()).then(json => {
        setProjects(json.data?.list || [])
        setLoading(false)
      })
  }, [status, search])

  // Count by status
  useEffect(() => {
    fetch('/api/v1/projects?pageSize=1').then(r => r.json()).then(() => {
      // Fetch each status count in parallel
      Promise.all(
        STATUS_TABS.filter(t => t.key).map(t =>
          fetch(`/api/v1/projects?status=${t.key}&pageSize=1`).then(r => r.json())
        )
      ).then(results => {
        const c: Record<string, number> = { '': 0 }
        results.forEach(r => {
          if (r.data?.total !== undefined) {
            c[''] += r.data.total
          }
        })
        results.forEach((r, i) => {
          const k = STATUS_TABS.filter(t => t.key)[i]?.key
          if (k && r.data?.total !== undefined) c[k] = r.data.total
          else if (k) c[k] = 0
        })
        setCounts(c)
      }).catch(() => {})
    }).catch(() => {})
  }, [])

  return (
    <div className="p-6 space-y-5">
      {/* 页头 */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">项目</h1>
          <p className="text-sm text-[#64748b] mt-0.5">管理所有项目，按状态筛选查看</p>
        </div>
        <Link href="/projects/new"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
          <Plus size={16} />新建项目
        </Link>
      </div>

      {/* 筛选栏 */}
      <div className="flex items-center gap-4 flex-wrap">
        {/* 状态 Tab */}
        <div className="flex gap-1 border-b border-[#252833] flex-1 min-w-0 overflow-x-auto">
          {STATUS_TABS.map(t => (
            <button key={t.key} onClick={() => setStatus(t.key)}
              className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
                status === t.key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
              }`}>
              {t.label}
              {counts[t.key] !== undefined && (
                <span className={`ml-1.5 px-1.5 py-px rounded-full text-[11px] font-semibold ${
                  status === t.key ? 'bg-indigo-500/20 text-indigo-400' : 'bg-[#252833] text-[#64748b]'
                }`}>{counts[t.key]}</span>
              )}
            </button>
          ))}
        </div>

        {/* 搜索 */}
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="搜索项目..."
            className="w-48 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500" />
        </div>

        {/* 清除筛选 */}
        {(status || search) && (
          <button onClick={() => { setStatus(''); setSearch('') }}
            className="text-xs text-indigo-400 hover:text-indigo-300 whitespace-nowrap">
            清空筛选
          </button>
        )}
      </div>

      {/* 项目列表 */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
        </div>
      ) : projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((p) => <ProjectCard key={p.id} {...p} />)}
        </div>
      ) : (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-16 text-center">
          <FolderOpen size={40} className="mx-auto text-[#333847] mb-4" />
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-2">
            {status ? `没有${STATUS_TABS.find(t => t.key === status)?.label || ''}状态的项目` : '暂无项目'}
          </h2>
          <p className="text-sm text-[#64748b] mb-5">
            {status ? '尝试切换其他状态筛选' : '创建第一个项目开始协作'}
          </p>
          {!status && (
            <Link href="/projects/new"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
              <Plus size={16} />新建项目
            </Link>
          )}
        </div>
      )}
    </div>
  )
}
