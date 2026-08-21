'use client'

import { useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import {
  FileText,
  FileSpreadsheet,
  Calendar,
  CheckCircle2,
  Clock,
  ChevronRight,
  BarChart3,
  Users,
  FolderOpen,
  ArrowDownToLine,
} from 'lucide-react'

const EXPORT_OPTIONS = [
  {
    id: 'my-tasks',
    title: '我的任务',
    description: '导出当前用户所有任务的 CSV 文件',
    icon: <CheckCircle2 size={20} />,
    color: '#6366f1',
    endpoint: '/api/v1/analytics/export?format=csv',
    format: 'CSV',
  },
  {
    id: 'project-tasks',
    title: '项目任务',
    description: '按项目导出任务清单（需选择项目）',
    icon: <FolderOpen size={20} />,
    color: '#3b82f6',
    endpoint: null,
    format: 'CSV',
    needsProject: true,
  },
  {
    id: 'weekly-report',
    title: '周报',
    description: '导出本周任务完成情况和工时统计',
    icon: <Calendar size={20} />,
    color: '#22c55e',
    endpoint: '/api/v1/analytics/reports/weekly',
    format: 'JSON',
  },
  {
    id: 'monthly-report',
    title: '月报',
    description: '导出本月任务完成情况和项目进度',
    icon: <BarChart3 size={20} />,
    color: '#8b5cf6',
    endpoint: '/api/v1/analytics/reports/monthly',
    format: 'JSON',
  },
  {
    id: 'team-stats',
    title: '团队统计',
    description: '导出团队成员任务分布数据',
    icon: <Users size={20} />,
    color: '#eab308',
    endpoint: '/api/v1/analytics/team',
    format: 'JSON',
  },
  {
    id: 'all-data',
    title: '全部数据',
    description: '导出所有任务数据（管理员权限）',
    icon: <FileSpreadsheet size={20} />,
    color: '#ef4444',
    endpoint: '/api/v1/analytics/export?format=csv&all=true',
    format: 'CSV',
    adminOnly: true,
  },
]

export default function ExportPage() {
  const [exporting, setExporting] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState('')
  const [projects, setProjects] = useState<{ id: string; name: string; leader?: { id: string; name: string } }[]>([])
  const [showProjectSelect, setShowProjectSelect] = useState(false)
  const { toast } = useToast()

  async function handleExport(option: typeof EXPORT_OPTIONS[0]) {
    if (option.needsProject && !selectedProject) {
      setShowProjectSelect(true)
      // Load projects
      const res = await fetch('/api/v1/projects?pageSize=50')
      const json = await res.json()
      setProjects(json.data?.list || [])
      return
    }

    setExporting(option.id)
    try {
      const url = option.needsProject
        ? `/api/v1/tasks?projectId=${selectedProject}&pageSize=500`
        : option.endpoint!

      if (option.format === 'CSV') {
        window.open(url, '_blank')
      } else {
        const res = await fetch(url)
        const json = await res.json()
        const blob = new Blob([JSON.stringify(json, null, 2)], {
          type: 'application/json',
        })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = `${option.id}-${new Date().toISOString().split('T')[0]}.json`
        link.click()
      }
    } catch {
      toast('error', '导出失败，请稍后重试')
    } finally {
      setExporting(null)
      setShowProjectSelect(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#f1f5f9]">数据导出</h1>
        <p className="text-sm text-[#64748b] mt-0.5">
          导出任务和统计数据，支持 CSV 和 JSON 格式
        </p>
      </div>

      {/* Project Select Dialog */}
      {showProjectSelect && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <h3 className="text-lg font-semibold text-[#f1f5f9] mb-4">选择项目</h3>
          <div className="space-y-2 mb-4">
            {projects.map((p) => (
              <label
                key={p.id}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedProject === p.id
                    ? 'bg-indigo-500/10 border border-indigo-500/30'
                    : 'bg-[#252833] border border-transparent hover:border-[#333847]'
                }`}
              >
                <input
                  type="radio"
                  name="project"
                  value={p.id}
                  checked={selectedProject === p.id}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  className="text-indigo-500 focus:ring-indigo-500"
                />
                <div>
                  <p className="text-sm text-[#e2e8f0]">{p.name}</p>
                  {p.leader?.name && (
                    <p className="text-xs text-[#475569]">{p.leader.name}</p>
                  )}
                </div>
              </label>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleExport(EXPORT_OPTIONS[1])}
              disabled={!selectedProject}
              className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
            >
              导出
            </button>
            <button
              onClick={() => setShowProjectSelect(false)}
              className="px-4 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* Export Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {EXPORT_OPTIONS.map((option) => (
          <div
            key={option.id}
            className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 hover:border-indigo-500/30 hover:shadow-lg transition-all group"
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${option.color}20` }}
              >
                <span style={{ color: option.color }}>{option.icon}</span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  option.format === 'CSV'
                    ? 'bg-blue-500/10 text-blue-400'
                    : 'bg-purple-500/10 text-purple-400'
                }`}
              >
                {option.format}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-[#f1f5f9] mb-2 group-hover:text-indigo-400 transition-colors">
              {option.title}
            </h3>
            <p className="text-sm text-[#94a3b8] mb-4">{option.description}</p>

            {option.adminOnly && (
              <p className="text-xs text-yellow-400 mb-3 flex items-center gap-1">
                <Clock size={12} />
                需要管理员权限
              </p>
            )}

            <button
              onClick={() => handleExport(option)}
              disabled={exporting === option.id}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
            >
              {exporting === option.id ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                  导出中...
                </>
              ) : (
                <>
                  <ArrowDownToLine size={16} />
                  导出 {option.format}
                  <ChevronRight size={16} />
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Info */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        <h2 className="text-lg font-semibold text-[#f1f5f9] mb-3 flex items-center gap-2">
          <FileText size={18} className="text-indigo-400" />
          导出说明
        </h2>
        <div className="space-y-2 text-sm text-[#94a3b8]">
          <p>• CSV 格式可直接用 Excel / WPS 打开</p>
          <p>• JSON 格式适合程序化处理和二次分析</p>
          <p>• 个人数据导出即时生效，团队数据需相应权限</p>
          <p>• 大量数据导出可能需要等待数秒</p>
        </div>
      </div>
    </div>
  )
}
