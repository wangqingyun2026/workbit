'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  FileText,
  Plus,
  Copy,
  Play,
  Clock,
  AlertCircle,
  CheckCircle2,
  Eye,
  Shield,
  User,
  LayoutTemplate,
  ArrowRight,
  Search,
} from 'lucide-react'

const PRESET_TEMPLATES = [
  {
    id: 'bug-fix',
    name: 'Bug 修复',
    description: '标准缺陷修复流程：复现 → 定位 → 修复 → 验证',
    icon: <AlertCircle size={18} />,
    color: '#ef4444',
    defaultPriority: 'high',
    defaultStatus: 'pending',
    subtasks: ['复现问题', '定位根因', '编写修复', '本地验证', '提交审核'],
    estimatedHours: 4,
  },
  {
    id: 'feature-dev',
    name: '功能开发',
    description: '新功能开发流程：设计 → 开发 → 测试 → 上线',
    icon: <Play size={18} />,
    color: '#3b82f6',
    defaultPriority: 'medium',
    defaultStatus: 'unplanned',
    subtasks: ['技术方案设计', '前端开发', '后端开发', '单元测试', '代码审核', '部署上线'],
    estimatedHours: 24,
  },
  {
    id: 'code-review',
    name: '代码审核',
    description: '代码审核任务模板：检查代码质量、规范和安全',
    icon: <Eye size={18} />,
    color: '#8b5cf6',
    defaultPriority: 'high',
    defaultStatus: 'pending',
    subtasks: ['代码风格检查', '逻辑审核', '安全审核', '性能评估', '提出改进意见'],
    estimatedHours: 2,
  },
  {
    id: 'doc-writing',
    name: '文档编写',
    description: '技术文档或需求文档编写流程',
    icon: <FileText size={18} />,
    color: '#22c55e',
    defaultPriority: 'low',
    defaultStatus: 'unplanned',
    subtasks: ['收集资料', '编写初稿', '内部审核', '修改定稿', '发布归档'],
    estimatedHours: 8,
  },
  {
    id: 'deploy',
    name: '部署上线',
    description: '应用部署上线标准流程',
    icon: <Shield size={18} />,
    color: '#eab308',
    defaultPriority: 'urgent',
    defaultStatus: 'pending',
    subtasks: ['打包构建', '环境检查', '数据库迁移', '灰度发布', '全量发布', '监控验证'],
    estimatedHours: 4,
  },
  {
    id: 'meeting',
    name: '会议纪要',
    description: '会议组织与跟进，包含会前准备和会后落实',
    icon: <User size={18} />,
    color: '#64748b',
    defaultPriority: 'medium',
    defaultStatus: 'unplanned',
    subtasks: ['发送会议邀请', '准备会议议程', '主持会议', '整理会议纪要', '跟进待办事项'],
    estimatedHours: 1.5,
  },
]

const PRIORITY_COLORS: Record<string, string> = {
  urgent: '#ef4444',
  high: '#f97316',
  medium: '#eab308',
  low: '#64748b',
}

export default function TaskTemplatesPage() {
  const [searchQuery, setSearchQuery] = useState('')

  const filtered = PRESET_TEMPLATES.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">任务模板</h1>
          <p className="text-sm text-[#64748b] mt-0.5">
            预设任务模板，快速创建标准化任务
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
            href="/tasks?action=new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95"
          >
            <Plus size={16} />
            新建任务
          </Link>
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((template) => (
          <div
            key={template.id}
            className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 hover:border-indigo-500/30 hover:shadow-lg transition-all group"
          >
            {/* Icon & Priority */}
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${template.color}20` }}
              >
                <span style={{ color: template.color }}>{template.icon}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-medium"
                  style={{
                    backgroundColor: `${PRIORITY_COLORS[template.defaultPriority]}15`,
                    color: PRIORITY_COLORS[template.defaultPriority],
                  }}
                >
                  {{
                    urgent: '紧急',
                    high: '高',
                    medium: '中',
                    low: '低',
                  }[template.defaultPriority] || template.defaultPriority}
                </span>
              </div>
            </div>

            <h3 className="text-lg font-semibold text-[#f1f5f9] mb-2 group-hover:text-indigo-400 transition-colors">
              {template.name}
            </h3>
            <p className="text-sm text-[#94a3b8] mb-4 line-clamp-2">
              {template.description}
            </p>

            {/* Subtasks Preview */}
            <div className="mb-4">
              <p className="text-xs text-[#475569] mb-2">
                包含 {template.subtasks.length} 个子任务：
              </p>
              <div className="space-y-1">
                {template.subtasks.slice(0, 3).map((st, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-[#94a3b8]">
                    <CheckCircle2 size={12} className="text-[#333847]" />
                    {st}
                  </div>
                ))}
                {template.subtasks.length > 3 && (
                  <p className="text-xs text-[#475569] pl-5">
                    +{template.subtasks.length - 3} 个
                  </p>
                )}
              </div>
            </div>

            {/* Meta */}
            <div className="flex items-center gap-3 text-xs text-[#64748b] mb-4">
              <span className="flex items-center gap-1">
                <Clock size={12} />
                约 {template.estimatedHours}h
              </span>
            </div>

            {/* Action */}
            <Link
              href={`/tasks/new?template=${template.id}`}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all group"
            >
              <Copy size={14} />
              使用此模板
              <ArrowRight size={14} />
            </Link>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-12 text-center">
          <LayoutTemplate size={40} className="mx-auto text-[#333847] mb-4" />
          <p className="text-sm text-[#475569]">未找到匹配的模板</p>
        </div>
      )}
    </div>
  )
}
