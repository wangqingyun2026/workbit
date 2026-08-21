'use client'

/**
 * TagSelector — 标签选择器（多选 + 创建）。
 *
 * 功能：
 * - 展示已选标签（可点击移除）
 * - 下拉列出可选标签（关键词过滤）
 * - 支持快速创建新标签并添加
 * - Loading / Empty 状态处理
 */

import { useState, useEffect, useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  类型                                                               */
/* ------------------------------------------------------------------ */

interface Tag {
  id: string
  name: string
  color?: string | null
}

interface Props {
  projectId: string
  taskId: string
  /** 外部通知标签变更 */
  onChanged?: () => void
  /** 自定义类名 */
  className?: string
}

/* ------------------------------------------------------------------ */
/*  组件                                                               */
/* ------------------------------------------------------------------ */

export function TagSelector({ projectId, taskId, onChanged, className }: Props) {
  const [taskTags, setTaskTags] = useState<Tag[]>([])
  const [projectTags, setProjectTags] = useState<Tag[]>([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [newTagName, setNewTagName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const { toast } = useToast()

  /* ---- 加载 ---- */
  useEffect(() => {
    loadTags()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, taskId])

  async function loadTags() {
    setError(null)
    try {
      const [taskRes, projRes] = await Promise.all([
        fetch(`/api/v1/tasks/${taskId}`).then((r) => r.json()),
        fetch(`/api/v1/projects/${projectId}/tags`).then((r) => r.json()),
      ])

      if (taskRes.code === 0) {
        const tags = (taskRes.data?.taskTags || []).map((tt: { tag: Tag }) => tt.tag)
        setTaskTags(tags)
      }
      if (projRes.code === 0) {
        setProjectTags(projRes.data || [])
      }
    } catch {
      setError('加载标签失败')
    }
  }

  /* ---- 已选 / 可选 ---- */
  const taskTagIds = useMemo(() => new Set(taskTags.map((t) => t.id)), [taskTags])

  const filteredAvailable = useMemo(() => {
    let list = projectTags.filter((pt) => !taskTagIds.has(pt.id))
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter((t) => t.name.toLowerCase().includes(q))
    }
    return list
  }, [projectTags, taskTagIds, search])

  /* ---- 添加标签 ---- */
  async function addTag(tagId: string) {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tagIds: [tagId] }),
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '标签已添加')
        await loadTags()
        onChanged?.()
      } else {
        toast('error', json.message || '添加失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setLoading(false)
      setShowDropdown(false)
    }
  }

  /* ---- 移除标签 ---- */
  async function removeTag(tagId: string) {
    setLoading(true)
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/tags?tagId=${tagId}`, {
        method: 'DELETE',
      })
      const json = await res.json()
      if (json.code === 0) {
        toast('success', '标签已移除')
        await loadTags()
        onChanged?.()
      } else {
        toast('error', json.message || '移除失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setLoading(false)
    }
  }

  /* ---- 创建并添加 ---- */
  async function createAndAdd() {
    const name = newTagName.trim()
    if (!name) return
    if (name.length > 20) {
      toast('warning', '标签名不超过 20 个字符')
      return
    }
    setLoading(true)
    try {
      const createRes = await fetch(`/api/v1/projects/${projectId}/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      })
      const createJson = await createRes.json()
      if (createJson.code !== 0) {
        toast('error', createJson.message || '创建失败')
        return
      }
      const newTag = createJson.data
      await addTag(newTag.id)
      setNewTagName('')
      setSearch('')
    } finally {
      setLoading(false)
    }
  }

  /* ---- 渲染 ---- */
  return (
    <div className={cn('space-y-1.5', className)}>
      {/* 已选标签 */}
      <div className="flex flex-wrap gap-1.5 min-h-[24px]">
        {taskTags.length === 0 && !loading && (
          <span className="text-xs text-[#64748b]">暂无标签</span>
        )}

        {taskTags.map((tag) => (
          <Badge
            key={tag.id}
            variant="secondary"
            className="cursor-pointer hover:bg-destructive/20 transition-colors pr-1 gap-1 select-none"
            onClick={() => removeTag(tag.id)}
            title={`点击移除「${tag.name}」`}
          >
            {tag.color && (
              <span
                className="size-2 rounded-full ring-1 ring-white/20"
                style={{ backgroundColor: tag.color }}
              />
            )}
            {tag.name}
            <span className="text-[10px] opacity-50 ml-0.5">×</span>
          </Badge>
        ))}

        {/* 添加按钮 */}
        <div className="relative inline-block">
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              setShowDropdown(!showDropdown)
              setSearch('')
              setNewTagName('')
            }}
            disabled={loading}
          >
            + 标签
          </Button>

          {showDropdown && (
            <>
              {/* 点击外部关闭 */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowDropdown(false)}
              />

              {/* 下拉面板 */}
              <div className="absolute z-20 top-full left-0 mt-1 w-56 bg-[#232733] border border-[#2a2f3a] rounded-lg shadow-xl p-2 space-y-2">
                {/* 搜索框 */}
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索标签..."
                  className="h-7 text-xs"
                />

                {/* 可选标签列表 */}
                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {filteredAvailable.length > 0 ? (
                    filteredAvailable.map((tag) => (
                      <button
                        key={tag.id}
                        className="w-full text-left px-2 py-1.5 text-sm text-[#f1f5f9] hover:bg-[#1a1d26] rounded flex items-center gap-2 transition-colors"
                        onClick={() => addTag(tag.id)}
                        disabled={loading}
                      >
                        {tag.color && (
                          <span
                            className="size-2.5 rounded-full flex-shrink-0 ring-1 ring-white/10"
                            style={{ backgroundColor: tag.color }}
                          />
                        )}
                        <span className="truncate">{tag.name}</span>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground px-2 py-1">
                      {search ? '无匹配标签' : '无可添加的标签'}
                    </p>
                  )}
                </div>

                {/* 创建新标签 */}
                <div className="border-t border-[#2a2f3a] pt-2 flex gap-1">
                  <Input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="新建标签..."
                    className="h-7 text-xs"
                    maxLength={20}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') createAndAdd()
                    }}
                  />
                  <Button
                    size="sm"
                    className="h-7 text-xs px-2 shrink-0"
                    onClick={createAndAdd}
                    disabled={!newTagName.trim() || loading}
                  >
                    创建
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 错误提示 */}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
