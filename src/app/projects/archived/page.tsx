'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Archive,
  RotateCcw,
  Search,
  Clock,
  Users,
  ListTodo,
  FolderOpen,
  Eye,
} from 'lucide-react'
import { format } from 'date-fns'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export default function ArchivedProjectsPage() {
  const [projects, setProjects] = useState<{ id: string; name: string; status: string; description?: string; owner?: { name: string }; leader?: { name: string }; productLine?: { name: string }; dueDate?: string; createdAt?: string; _count?: { tasks: number; members: number } }[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [restoring, setRestoring] = useState<string | null>(null)
  const [restoreTargetId, setRestoreTargetId] = useState<string | null>(null)

  useEffect(() => {
    loadProjects()
  }, [])

  async function loadProjects() {
    const res = await fetch('/api/v1/projects?status=archived&pageSize=50')
    const json = await res.json()
    setProjects(json.data?.list || [])
    setLoading(false)
  }

  async function handleRestoreConfirmed() {
    if (!restoreTargetId) return
    setRestoring(restoreTargetId)
    const res = await fetch(`/api/v1/projects/${restoreTargetId}/restore`, {
      method: 'POST',
    })
    if (res.ok) {
      loadProjects()
    }
    setRestoring(null)
    setRestoreTargetId(null)
  }

  const filtered = projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.leader?.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">已归档项目</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            归档的项目仅可查看，不可编辑和新建任务
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索..."
              className="w-48 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <Link
            href="/projects"
            className="px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
          >
            活跃项目
          </Link>
        </div>
      </div>

      {/* Projects List */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 opacity-80 hover:opacity-100 hover:border-[#333847] transition-all group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-lg bg-[#252833] flex items-center justify-center">
                  <Archive size={20} className="text-[#475569]" />
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => setRestoreTargetId(project.id)}
                    disabled={restoring === project.id}
                    className="p-1.5 text-[#475569] hover:text-green-400 transition-colors rounded-lg hover:bg-primary/100/10"
                    title="恢复项目"
                  >
                    <RotateCcw size={16} className={restoring === project.id ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <Link href={`/projects/${project.id}`}>
                <h3 className="text-lg font-semibold text-[#f1f5f9] mb-2 group-hover:text-indigo-400 transition-colors">
                  {project.name}
                </h3>
              </Link>

              {project.description && (
                <p className="text-sm text-[#94a3b8] mb-4 line-clamp-2">
                  {project.description}
                </p>
              )}

              <div className="flex items-center gap-3 text-xs text-[#64748b] mb-4">
                {project.leader && (
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {project.leader.name}
                  </span>
                )}
                {project.productLine && (
                  <span className="flex items-center gap-1">
                    <FolderOpen size={12} />
                    {project.productLine.name}
                  </span>
                )}
                {project._count && (
                  <span className="flex items-center gap-1">
                    <ListTodo size={12} />
                    {project._count.tasks} 任务
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#252833]">
                <span className="text-xs text-[#475569] flex items-center gap-1">
                  <Clock size={12} />
                  {project.createdAt
                    ? format(new Date(project.createdAt), 'yyyy/MM/dd')
                    : '-'}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1"
                  >
                    <Eye size={12} />
                    查看
                  </Link>
                  <button
                    onClick={() => setRestoreTargetId(project.id)}
                    disabled={restoring === project.id}
                    className="text-xs text-green-400 hover:text-green-300 transition-colors flex items-center gap-1"
                  >
                    <RotateCcw size={12} className={restoring === project.id ? 'animate-spin' : ''} />
                    恢复
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-12 text-center">
          <Archive size={40} className="mx-auto text-[#333847] mb-4" />
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-2">暂无归档项目</h2>
          <p className="text-sm text-[#64748b]">
            归档的项目会显示在这里，可以随时恢复
          </p>
        </div>
      )}

      <ConfirmDialog
        open={!!restoreTargetId}
        title="恢复项目"
        description="确定恢复此项目？"
        confirmLabel="确认恢复"
        onConfirm={handleRestoreConfirmed}
        onCancel={() => setRestoreTargetId(null)}
      />
    </div>
  )
}
