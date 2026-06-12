'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  LayoutTemplate,
  Plus,
  Copy,
  Eye,
  Clock,
  Building2,
  Users,
  ListTodo,
  ArrowRight,
  Search,
  FolderOpen,
} from 'lucide-react'

export default function ProjectTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([])
  const [productLines, setProductLines] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    async function load() {
      const [linesRes] = await Promise.all([
        fetch('/api/v1/settings/product-lines'),
      ])
      const lines = (await linesRes.json()).data || []
      setProductLines(lines)

      // Treat product lines as templates since they define project categories
      setTemplates(
        lines.map((pl: any) => ({
          id: pl.id,
          name: pl.name,
          description: pl.description || '标准项目模板',
          projectCount: pl._count?.projects || 0,
          sort: pl.sort,
        }))
      )
      setLoading(false)
    }
    load()
  }, [])

  const filtered = templates.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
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
          <h1 className="text-2xl font-bold text-[#f1f5f9]">项目模板</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            基于产品线快速创建标准化项目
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
              placeholder="搜索模板..."
              className="w-48 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95"
          >
            <Plus size={16} />
            新建项目
          </Link>
        </div>
      </div>

      {/* Templates Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((template) => (
            <div
              key={template.id}
              className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 hover:border-indigo-500/30 hover:shadow-lg transition-all group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                  <LayoutTemplate size={20} className="text-indigo-400" />
                </div>
                <span className="text-xs text-[#475569]">#{template.sort}</span>
              </div>

              <h3 className="text-lg font-semibold text-[#f1f5f9] mb-2 group-hover:text-indigo-400 transition-colors">
                {template.name}
              </h3>
              <p className="text-sm text-[#94a3b8] mb-4 line-clamp-2">
                {template.description}
              </p>

              <div className="flex items-center gap-4 text-xs text-[#64748b] mb-4">
                <span className="flex items-center gap-1">
                  <FolderOpen size={12} />
                  {template.projectCount} 个项目
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={12} />
                  即开即用
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/projects/new?productLineId=${template.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all"
                >
                  <Copy size={14} />
                  使用此模板
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href={`/settings/product-lines/${template.id}`}
                  className="px-2 py-2 text-xs text-[#64748b] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
                  title="查看详情"
                >
                  <Eye size={14} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-12 text-center">
          <LayoutTemplate size={40} className="mx-auto text-[#333847] mb-4" />
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-2">暂无模板</h2>
          <p className="text-sm text-[#64748b] mb-4">
            产品线即项目模板，先去设置中创建产品线
          </p>
          <Link
            href="/settings"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all"
          >
            前往设置
          </Link>
        </div>
      )}

      {/* Info Section */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        <h2 className="text-lg font-semibold text-[#f1f5f9] mb-3 flex items-center gap-2">
          <Building2 size={18} className="text-indigo-400" />
          关于项目模板
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-[#252833]">
            <h3 className="font-medium text-[#e2e8f0] mb-1">标准化流程</h3>
            <p className="text-[#94a3b8] text-xs">
              基于产品线模板创建的项目自动继承审核配置和默认设置
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#252833]">
            <h3 className="font-medium text-[#e2e8f0] mb-1">快速启动</h3>
            <p className="text-[#94a3b8] text-xs">
              预置任务阶段和常见里程碑，减少重复配置工作
            </p>
          </div>
          <div className="p-4 rounded-lg bg-[#252833]">
            <h3 className="font-medium text-[#e2e8f0] mb-1">灵活定制</h3>
            <p className="text-[#94a3b8] text-xs">
              模板仅作为起点，创建后可根据实际需求自由调整
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
