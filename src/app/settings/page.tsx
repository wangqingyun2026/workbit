'use client'

import { useState, useEffect } from 'react'
import {
  Layers,
  Server,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Key,
  FileText,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

type Tab = 'product-lines' | 'system' | 'about'

// ─── Product Lines Management ────────────────────────────────────
function ProductLinesTab() {
  const [lines, setLines] = useState<{ id: string; name: string; description?: string; sort: number; _count?: { tasks: number; members: number; projects: number } }[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [deleteLineId, setDeleteLineId] = useState<string | null>(null)

  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newSort, setNewSort] = useState(0)

  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')

  useEffect(() => { loadLines() }, [])

  async function loadLines() {
    const res = await fetch('/api/v1/settings/product-lines')
    const json = await res.json()
    setLines(json.data || [])
    setLoading(false)
  }

  async function handleCreate() {
    if (!newName.trim()) return
    setSaving(true)
    const res = await fetch('/api/v1/settings/product-lines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), description: newDesc, sort: newSort }),
    })
    if (res.ok) {
      setShowCreate(false)
      setNewName('')
      setNewDesc('')
      setNewSort(0)
      loadLines()
      setMessage({ type: 'success', text: '产品线已创建' })
    } else {
      const json = await res.json()
      setMessage({ type: 'error', text: json.error || '创建失败' })
    }
    setSaving(false)
    setTimeout(() => setMessage(null), 3000)
  }

  async function handleUpdate(id: string) {
    setSaving(true)
    const res = await fetch(`/api/v1/settings/product-lines/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName, description: editDesc }),
    })
    if (res.ok) {
      setEditingId(null)
      loadLines()
      setMessage({ type: 'success', text: '已更新' })
    } else {
      const json = await res.json()
      setMessage({ type: 'error', text: json.error || '更新失败' })
    }
    setSaving(false)
    setTimeout(() => setMessage(null), 3000)
  }

  async function handleDelete() {
    if (!deleteLineId) return
    const res = await fetch(`/api/v1/settings/product-lines/${deleteLineId}`, { method: 'DELETE' })
    if (res.ok) {
      loadLines()
      setMessage({ type: 'success', text: '已删除' })
    } else {
      const json = await res.json()
      setMessage({ type: 'error', text: json.error || '删除失败' })
    }
    setDeleteLineId(null)
    setTimeout(() => setMessage(null), 3000)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Messages */}
      {message && (
        <div
          className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
            message.type === 'success'
              ? 'bg-primary/10 border border-green-500/20 text-green-400'
              : 'bg-primary/10 border border-red-500/20 text-red-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#f1f5f9]">产品线管理</h2>
          <p className="text-xs text-[#64748b] mt-1">产品线用于分类项目，同时也是项目模板来源</p>
        </div>
        <button
          onClick={() => {
            setShowCreate(true)
            setNewName('')
            setNewDesc('')
            setNewSort(lines.length)
          }}
          className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all"
        >
          <Plus size={16} />
          新建产品线
        </button>
      </div>

      {/* Create Form */}
      {showCreate && (
        <div className="rounded-lg bg-[#252833] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#e2e8f0]">新建产品线</h3>
            <button onClick={() => setShowCreate(false)} className="text-[#64748b] hover:text-[#94a3b8]">
              <X size={16} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="产品线名称"
              className="px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
            />
            <input
              type="number"
              value={newSort}
              onChange={(e) => setNewSort(parseInt(e.target.value) || 0)}
              placeholder="排序"
              className="px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
            />
          </div>
          <textarea
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="描述（可选）"
            rows={2}
            className="w-full px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 resize-none"
          />
          <button
            onClick={handleCreate}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            创建
          </button>
        </div>
      )}

      {/* Lines List */}
      <div className="space-y-2">
        {lines.map((line) => (
          <div
            key={line.id}
            className="rounded-lg border border-[#252833] bg-[#252833] p-4 hover:border-[#333847] transition-colors group"
          >
            {editingId === line.id ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    value={line.sort}
                    readOnly
                    className="px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] opacity-50"
                  />
                </div>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 resize-none"
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleUpdate(line.id)}
                    disabled={saving}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-500 rounded-lg hover:bg-indigo-600 transition-colors"
                  >
                    保存
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1.5 text-xs text-[#94a3b8] hover:text-[#e2e8f0] transition-colors"
                  >
                    取消
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center mt-0.5">
                    <Layers size={16} className="text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-medium text-[#e2e8f0]">{line.name}</h4>
                    {line.description && (
                      <p className="text-xs text-[#64748b] mt-0.5">{line.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-[#475569]">
                      <span>排序: {line.sort}</span>
                      {line._count && <span>{line._count.projects} 个项目</span>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => {
                      setEditingId(line.id)
                      setEditName(line.name)
                      setEditDesc(line.description || '')
                    }}
                    className="p-1.5 text-[#475569] hover:text-indigo-400 transition-colors rounded"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setDeleteLineId(line.id)}
                    className="p-1.5 text-[#475569] hover:text-red-400 transition-colors rounded"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {lines.length === 0 && (
          <div className="text-center py-8">
            <Layers size={32} className="mx-auto text-[#333847] mb-2" />
            <p className="text-sm text-[#475569]">暂无产品线</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteLineId}
        title="删除产品线"
        description="确定删除此产品线？"
        confirmLabel="确认删除"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteLineId(null)}
      />
    </div>
  )
}

// ─── System Config Tab ───────────────────────────────────────────
function SystemTab() {
  const [configs, setConfigs] = useState<{ key: string; value: string; description?: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/v1/settings/configs')
      .then((r) => r.json())
      .then((json) => {
        setConfigs(json.data || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  async function handleSave(key: string) {
    setSaving(true)
    await fetch('/api/v1/settings/configs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value: editValue }),
    })
    setEditingKey(null)
    // Reload
    const res = await fetch('/api/v1/settings/configs')
    const json = await res.json()
    setConfigs(json.data || [])
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#f1f5f9]">系统配置</h2>
        <p className="text-xs text-[#64748b] mt-1">管理系统级别的配置参数（需要管理员权限）</p>
      </div>

      {configs.length > 0 ? (
        <div className="space-y-2">
          {configs.map((config) => (
            <div
              key={config.key}
              className="rounded-lg border border-[#252833] bg-[#252833] p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Key size={16} className="text-indigo-400" />
                  <div>
                    <p className="text-sm font-mono text-[#e2e8f0]">{config.key}</p>
                    {config.description && (
                      <p className="text-xs text-[#475569] mt-0.5">{config.description}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {editingKey === config.key ? (
                    <>
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="px-3 py-1.5 text-sm bg-[#1a1d26] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 w-48"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSave(config.key)}
                        disabled={saving}
                        className="p-1.5 text-green-400 hover:text-green-300 transition-colors"
                      >
                        <Save size={14} />
                      </button>
                      <button
                        onClick={() => setEditingKey(null)}
                        className="p-1.5 text-[#475569] hover:text-[#94a3b8] transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm text-[#94a3b8] font-mono">{config.value}</span>
                      <button
                        onClick={() => {
                          setEditingKey(config.key)
                          setEditValue(config.value)
                        }}
                        className="p-1.5 text-[#475569] hover:text-indigo-400 transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <Server size={32} className="mx-auto text-[#333847] mb-2" />
          <p className="text-sm text-[#475569]">暂无系统配置（需要管理员权限查看）</p>
        </div>
      )}
    </div>
  )
}

// ─── About Tab ────────────────────────────────────────────────────
function AboutTab() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#f1f5f9]">关于系统</h2>
        <p className="text-xs text-[#64748b] mt-1">Workbit — AI-Native 团队协作项目管理工具</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-[#252833] bg-[#252833] p-4">
          <h3 className="text-sm font-semibold text-[#e2e8f0] mb-2">技术栈</h3>
          <div className="space-y-1 text-xs text-[#94a3b8]">
            <p>Next.js 14 (App Router)</p>
            <p>Tailwind CSS · Prisma ORM</p>
            <p>PostgreSQL 15 · Redis 7</p>
            <p>NextAuth.js · PWA</p>
          </div>
        </div>
        <div className="rounded-lg border border-[#252833] bg-[#252833] p-4">
          <h3 className="text-sm font-semibold text-[#e2e8f0] mb-2">功能模块</h3>
          <div className="space-y-1 text-xs text-[#94a3b8]">
            <p>项目管理 · 任务看板 · 甘特图</p>
            <p>组织架构 · RBAC 权限</p>
            <p>复盘统计 · 数据导出 · 通知</p>
            <p>操作日志 · 文件管理</p>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-[#252833] bg-[#252833] p-4">
        <h3 className="text-sm font-semibold text-[#e2e8f0] mb-2">设计规范</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#0f1117', border: '1px solid #252833' }} />
            <span className="text-[#94a3b8]">背景 #0f1117</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#1a1d26', border: '1px solid #252833' }} />
            <span className="text-[#94a3b8]">卡片 #1a1d26</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gradient-to-r from-indigo-500 to-purple-500" />
            <span className="text-[#94a3b8]">强调 #6366f1</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded" style={{ backgroundColor: '#252833', border: '1px solid #333847' }} />
            <span className="text-[#94a3b8]">输入 #252833</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Main Settings Page ──────────────────────────────────────────
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>('product-lines')

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'product-lines', label: '产品线', icon: <Layers size={16} /> },
    { key: 'system', label: '系统配置', icon: <Server size={16} /> },
    { key: 'about', label: '关于', icon: <FileText size={16} /> },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#f1f5f9]">系统设置</h1>
        <p className="text-sm text-[#64748b] mt-0.5">管理产品线、系统配置和应用信息</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#252833]">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.key
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        {activeTab === 'product-lines' && <ProductLinesTab />}
        {activeTab === 'system' && <SystemTab />}
        {activeTab === 'about' && <AboutTab />}
      </div>
    </div>
  )
}
