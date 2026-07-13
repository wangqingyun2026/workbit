'use client'

/**
 * MemberPicker —— 成员选择弹窗（ui-1to1 计划 C5）。
 *
 * 复用点：任务指派/重指派（替换 TaskActionBar 的 prompt 输 ID）、协作人添加、
 * 项目成员添加（owner 跨部门邀请）、负责人转让。
 *
 * 数据源二选一：
 * - { type: 'users' }            → GET /api/v1/users?search=（org-scope 由后端管）
 * - { type: 'projectMembers' }   → GET /api/v1/projects/:id/members（限项目成员，转让/协作人场景）
 */

import { useState, useEffect, useMemo } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api-client'
import { cn } from '@/lib/utils'

export interface PickableMember {
  id: string
  name: string
  email?: string
  department?: { id: string; name: string } | null
  position?: string | null
}

type MemberSource = { type: 'users' } | { type: 'projectMembers'; projectId: string }

interface MemberPickerProps {
  open: boolean
  title?: string
  description?: string
  source: MemberSource
  /** 排除的用户 id（如当前负责人、已是成员者） */
  excludeIds?: string[]
  confirmLabel?: string
  loading?: boolean
  /** 选中项下方的附加渲染（如指派冲突检测面板，E5 接 assign-check） */
  renderSelectedExtra?: (member: PickableMember) => React.ReactNode
  onConfirm: (member: PickableMember) => void
  onClose: () => void
}

interface UserRow {
  id: string
  name: string
  email?: string
  position?: string | null
  department?: { id: string; name: string } | null
}

interface ProjectMemberRow {
  userId: string
  role: string
  user: { id: string; name: string; email?: string; department?: { id: string; name: string } | null }
}

export function MemberPicker({
  open,
  title = '选择成员',
  description,
  source,
  excludeIds = [],
  confirmLabel = '确认',
  loading,
  renderSelectedExtra,
  onConfirm,
  onClose,
}: MemberPickerProps) {
  const [search, setSearch] = useState('')
  const [members, setMembers] = useState<PickableMember[]>([])
  const [fetching, setFetching] = useState(false)
  const [selected, setSelected] = useState<PickableMember | null>(null)

  // 拉取候选（users 源带 300ms 防抖搜索；projectMembers 源一次拉全、前端过滤）
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const timer = setTimeout(async () => {
      setFetching(true)
      try {
        if (source.type === 'users') {
          const { data } = await api.get<{ list: UserRow[] }>(
            `/api/v1/users?pageSize=50${search ? `&search=${encodeURIComponent(search)}` : ''}`,
            { silent: true },
          )
          if (!cancelled) {
            setMembers(
              (data?.list ?? []).map((u) => ({
                id: u.id,
                name: u.name,
                email: u.email,
                department: u.department ?? null,
                position: u.position ?? null,
              })),
            )
          }
        } else {
          const { data } = await api.get<ProjectMemberRow[]>(
            `/api/v1/projects/${source.projectId}/members`,
            { silent: true },
          )
          if (!cancelled) {
            setMembers(
              (data ?? []).map((m) => ({
                id: m.user.id,
                name: m.user.name,
                email: m.user.email,
                department: m.user.department ?? null,
              })),
            )
          }
        }
      } catch {
        if (!cancelled) setMembers([])
      } finally {
        if (!cancelled) setFetching(false)
      }
    }, source.type === 'users' ? 300 : 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [open, search, source.type, source.type === 'projectMembers' ? source.projectId : ''])

  const visible = useMemo(() => {
    const base = members.filter((m) => !excludeIds.includes(m.id))
    if (source.type === 'projectMembers' && search) {
      return base.filter((m) => m.name.includes(search) || m.email?.includes(search))
    }
    return base
  }, [members, excludeIds, search, source.type])

  function handleClose() {
    setSearch('')
    setSelected(null)
    onClose()
  }

  function handleConfirm() {
    if (!selected || loading) return
    onConfirm(selected)
    setSearch('')
    setSelected(null)
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={handleClose} disabled={loading}>
            取消
          </Button>
          <Button onClick={handleConfirm} disabled={!selected || loading}>
            {loading ? '处理中...' : confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="text-sm text-muted-foreground mb-3">{description}</p>}
      <Input
        placeholder="搜索姓名或邮箱"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="mt-3 max-h-64 overflow-y-auto flex flex-col gap-1">
        {fetching && <p className="text-sm text-muted-foreground py-4 text-center">加载中...</p>}
        {!fetching && visible.length === 0 && (
          <p className="text-sm text-muted-foreground py-4 text-center">未找到成员</p>
        )}
        {!fetching &&
          visible.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelected(m)}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-left transition-colors',
                selected?.id === m.id ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
              )}
            >
              <span className="size-7 rounded-full bg-muted grid place-items-center text-xs shrink-0">
                {m.name[0]}
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{m.name}</span>
                <span className="block text-xs text-muted-foreground truncate">
                  {[m.department?.name, m.position].filter(Boolean).join(' · ') || m.email || ''}
                </span>
              </span>
            </button>
          ))}
      </div>
      {selected && renderSelectedExtra?.(selected)}
    </Modal>
  )
}
