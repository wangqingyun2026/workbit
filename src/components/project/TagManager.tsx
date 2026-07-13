'use client'

/**
 * TagManager — 项目设置标签管理弹窗（CRUD）。
 *
 * 功能：
 * - 列出项目所有标签，显示名称 + 颜色 + 创建时间
 * - 创建新标签（名称 + 可选颜色）
 * - 编辑标签名称和颜色
 * - 删除标签（二次确认）
 * - Loading / Empty / Error 状态
 */

import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  类型                                                               */
/* ------------------------------------------------------------------ */

interface Tag {
  id: string
  name: string
  color?: string | null
  createdAt?: string
  _count?: { taskTags: number }
}

interface TagManagerProps {
  open: boolean
  projectId: string
  onClose: () => void
}

/* ------------------------------------------------------------------ */
/*  预设颜色                                                           */
/* ------------------------------------------------------------------ */

const PRESET_COLORS = [
  '#6366f1', '#8b5cf6', '#a855f7', '#ec4899',
  '#f43f5e', '#ef4444', '#f97316', '#f59e0b',
  '#84cc16', '#22c55e', '#14b8a6', '#06b6d4',
  '#3b82f6', '#64748b', '#78716c',
]

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export function TagManager({ open, projectId, onClose }: TagManagerProps) {
  const [tags, setTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /* 新建表单 */
  const [newName, setNewName] = useState('')
  const [newColor, setNewColor] = useState(PRESET_COLORS[0])

  /* 编辑状态 */
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState('')

  /* 删除确认 */
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const { toast } = useToast()

  /* ---- 加载标签 ---- */
  const loadTags = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/tags`)
      const json = await res.json()
      if (json.code === 0) {
        setTags(json.data || [])
      } else {
        setError(json.message || '加载失败')
      }
    } catch {
      setError('网络错误')
    } finally {
      setLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (open) {
      loadTags()
      // 重置表单
      setNewName('')
      setNewColor(PRESET_COLORS[0])
      setEditingId(null)
      setDeletingId(null)
    }
  }, [open, loadTags])

  /* ---- CRUD ---- */
  async function handleCreate() {
    const name = newName.trim()
    if (!name) {
      toast('warning', '标签名不能为空')
      return
    }
    if (name.length > 20) {
      toast('warning', '标签名不超过 20 个字符')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, color: newColor }),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '标签已创建')
        setNewName('')
        setNewColor(PRESET_COLORS[0])
        await loadTags()
      } else {
        toast('error', json.message || '创建失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdate(tagId: string) {
    const name = editName.trim()
    if (!name) {
      toast('warning', '标签名不能为空')
      return
    }
    if (name.length > 20) {
      toast('warning', '标签名不超过 20 个字符')
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/tags/${tagId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, color: editColor }),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '标签已更新')
        setEditingId(null)
        await loadTags()
      } else {
        toast('error', json.message || '更新失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(tagId: string) {
    setSaving(true)
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/tags/${tagId}`, {
        method: 'DELETE',
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '标签已删除')
        setDeletingId(null)
        await loadTags()
      } else {
        toast('error', json.message || '删除失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setSaving(false)
    }
  }

  function startEdit(tag: Tag) {
    setEditingId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color || PRESET_COLORS[0])
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName('')
    setEditColor('')
  }

  /* ---- 不显示时返回 null ---- */
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center">
      {/* 遮罩 */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* 弹窗 */}
      <div className="relative bg-[#1a1d26] border border-[#2a2f3a] rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col animate-in zoom-in-95 fade-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2f3a]">
          <h3 className="text-lg font-semibold text-[#f1f5f9]">标签管理</h3>
          <button
            onClick={onClose}
            className="text-[#64748b] hover:text-[#f1f5f9] text-lg leading-none transition-colors"
            aria-label="关闭"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* 新建区域 */}
          <div className="space-y-3 pb-4 border-b border-[#2a2f3a]">
            <h4 className="text-sm font-medium text-[#f1f5f9]">新建标签</h4>
            <div className="flex gap-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="标签名称"
                className="flex-1"
                maxLength={20}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreate()
                }}
              />
              <Button size="sm" onClick={handleCreate} disabled={saving || !newName.trim()}>
                创建
              </Button>
            </div>
            {/* 颜色选择 */}
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  className={cn(
                    'size-6 rounded-full border-2 transition-all',
                    newColor === c
                      ? 'border-white scale-110 shadow-lg'
                      : 'border-transparent hover:scale-105',
                  )}
                  style={{ backgroundColor: c }}
                  onClick={() => setNewColor(c)}
                  title={c}
                />
              ))}
            </div>
          </div>

          {/* 标签列表 */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-[#f1f5f9]">
              已有标签
              {tags.length > 0 && (
                <span className="text-muted-foreground ml-1 text-xs">({tags.length})</span>
              )}
            </h4>

            {loading ? (
              <div className="text-center py-6 text-sm text-muted-foreground">加载中...</div>
            ) : error ? (
              <div className="text-center py-6 text-sm text-red-400">{error}</div>
            ) : tags.length === 0 ? (
              <div className="text-center py-6 text-sm text-muted-foreground">
                暂无标签，请创建第一个
              </div>
            ) : (
              <div className="space-y-1.5">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg bg-[#0f1117] border border-[#2a2f3a]/50 group hover:border-[#2a2f3a] transition-colors"
                  >
                    {/* 颜色点 + 名称 */}
                    {editingId === tag.id ? (
                      <>
                        {/* 编辑模式 */}
                        <div className="flex flex-wrap gap-1 mb-1">
                          {PRESET_COLORS.map((c) => (
                            <button
                              key={c}
                              className={cn(
                                'size-5 rounded-full border-2 transition-all',
                                editColor === c
                                  ? 'border-white scale-110'
                                  : 'border-transparent hover:scale-105',
                              )}
                              style={{ backgroundColor: c }}
                              onClick={() => setEditColor(c)}
                            />
                          ))}
                        </div>
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 h-7 text-sm"
                          maxLength={20}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleUpdate(tag.id)
                            if (e.key === 'Escape') cancelEdit()
                          }}
                        />
                        <Button
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => handleUpdate(tag.id)}
                          disabled={saving}
                        >
                          保存
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={cancelEdit}
                        >
                          取消
                        </Button>
                      </>
                    ) : (
                      <>
                        <span
                          className="size-3 rounded-full flex-shrink-0 ring-1 ring-white/10"
                          style={{ backgroundColor: tag.color || '#64748b' }}
                        />
                        <span className="flex-1 text-sm text-[#f1f5f9] truncate">{tag.name}</span>
                        {tag._count != null && (
                          <span className="text-[10px] text-muted-foreground">
                            {tag._count.taskTags} 个任务
                          </span>
                        )}

                        {/* 操作按钮（hover 显示） */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-1.5 text-xs"
                            onClick={() => startEdit(tag)}
                          >
                            编辑
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-1.5 text-xs text-red-400 hover:text-red-300"
                            onClick={() => setDeletingId(tag.id)}
                          >
                            删除
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-3 border-t border-[#2a2f3a]">
          <Button variant="outline" size="sm" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>

      {/* 删除确认弹窗 */}
      {deletingId && (
        <div className="fixed inset-0 z-[1250] flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40" onClick={() => setDeletingId(null)} />
          <div className="relative bg-[#232733] border border-[#2a2f3a] rounded-lg shadow-xl w-full max-w-sm mx-4 p-5 animate-in zoom-in-95 fade-in">
            <h4 className="text-base font-semibold text-[#f1f5f9] mb-2">确认删除</h4>
            <p className="text-sm text-[#94a3b8] mb-4">
              删除标签后，所有任务上的该标签将被移除。此操作不可撤销。
            </p>
            <div className="flex justify-end gap-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDeletingId(null)}
                disabled={saving}
              >
                取消
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(deletingId)}
                disabled={saving}
              >
                {saving ? '删除中...' : '确认删除'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
