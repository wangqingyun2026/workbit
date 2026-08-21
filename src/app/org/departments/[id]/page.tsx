'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Building2, Users, Pencil, Trash2, GitFork,
  Info, X, Loader2,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useToast } from '@/hooks/use-toast'

export default function DepartmentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const deptId = params.id as string

  const [department, setDepartment] = useState<{
  id: string; name: string; parentId?: string | null
  users: { id: string; name: string; email: string; status: string; position?: string; userRoles?: { role: { name: string } }[] }[]
  children: { id: string; name: string; userCount?: number; users: unknown[] }[]
  userCount?: number; childCount?: number; createdAt?: string; updatedAt?: string; path?: string; parentName?: string
} | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const { toast } = useToast()

  // Edit modal
  const [editOpen, setEditOpen] = useState(false)
  const [editName, setEditName] = useState('')
  const [editParentId, setEditParentId] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [allDepts, setAllDepts] = useState<{ id: string; name: string; parentId?: string | null }[]>([])

  useEffect(() => {
    fetchDepartment()
  }, [deptId])

  async function fetchDepartment() {
    const res = await fetch(`/api/v1/departments/${deptId}`)
    const json = await res.json()
    setDepartment(json.data)
    setLoading(false)
  }

  function openEdit() {
    if (!department) return
    setEditName(department.name || '')
    setEditParentId(department.parentId || '')
    setEditOpen(true)
    fetch('/api/v1/departments')
      .then(r => r.json())
      .then(j => setAllDepts(j.data || []))
  }

  async function handleSaveEdit() {
    if (!editName.trim()) return
    setEditSaving(true)
    try {
      const body: Record<string, unknown> = { name: editName.trim() }
      // 变更了上级才发 parentId；'' 表示移到顶级（后端接 null）
      if (editParentId !== (department?.parentId || '')) body.parentId = editParentId || null
      const res = await fetch(`/api/v1/departments/${deptId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) {
        setEditOpen(false)
        fetchDepartment()
        toast('success', '部门已更新')
      } else {
        const json = await res.json()
        toast('error', json.message || '保存失败')
      }
    } catch {
      toast('error', '网络错误')
    } finally {
      setEditSaving(false)
    }
  }

  async function handleDelete() {
    setConfirmDeleteOpen(false)
    const res = await fetch(`/api/v1/departments/${deptId}`, { method: 'DELETE' })
    if (res.ok) {
      toast('success', '部门已删除')
      router.push('/org')
    } else {
      const json = await res.json()
      toast('error', json.message || '删除失败')
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ width: 32, height: 32, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
      </div>
    )
  }

  if (!department) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>部门不存在</p>
        <Link href="/org" style={{ color: '#6366f1', fontSize: 13, marginTop: 8, display: 'inline-block' }}>
          返回组织架构
        </Link>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Link href="/org" style={{ color: 'var(--text-tertiary)', display: 'flex', marginRight: 4 }}>
              <ArrowLeft size={18} />
            </Link>
            <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>{department.name}</h1>
            <span className="proto-pill">{department.path || '/'}</span>
            <span className="proto-tag accent"><span className="dot"></span>启用</span>
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Building2 size={13} />上级 {department.parentName || '顶级部门'}
            </span>
            <span style={{ color: 'var(--text-tertiary)' }}>|</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Users size={13} />{department.users?.length ?? 0} 成员
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="proto-btn secondary" onClick={openEdit}>
            <Pencil size={15} />编辑部门
          </button>
          <button className="proto-btn primary" onClick={() => router.push(`/org/departments/new?parentId=${deptId}`)}>
            <GitFork size={15} />新建子部门
          </button>
        </div>
      </div>

      <div className="proto-col-2-1">
        {/* Left Column: Members + Sub-departments */}
        <div>
          {/* Members */}
          <div className="proto-card" style={{ marginBottom: 20 }}>
            <div className="proto-card-head">
              <div className="proto-card-title">成员列表</div>
              <span className="proto-pill">{department.users?.length ?? 0}</span>
            </div>
            <div className="proto-card-body" style={{ padding: 0, overflowX: 'auto' }}>
              {department.users?.length > 0 ? (
                <table className="proto-table">
                  <thead>
                    <tr>
                      <th>姓名</th>
                      <th>角色</th>
                      <th>状态</th>
                      <th>邮箱</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {department.users.map((user: { id: string; name: string; email: string; status?: string; userRoles?: { role: { name: string } }[] }) => (
                      <tr key={user.id}>
                        <td><b>{user.name}</b></td>
                        <td>{user.userRoles?.map((r: { role: { name: string } }) => r.role.name).join('、') || '-'}</td>
                        <td>
                          <span className={`proto-tag ${user.status === 'active' ? 't-completed' : 't-danger'}`}>
                            <span className="dot"></span>
                            {user.status === 'active' ? 'active' : 'disabled'}
                          </span>
                        </td>
                        <td className="proto-mono" style={{ fontSize: 12 }}>{user.email}</td>
                        <td>
                          <Link href={`/org/users/${user.id}`} className="proto-btn ghost sm">详情</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="proto-empty" style={{ padding: 32 }}>
                  <Users className="e-icon" size={40} />
                  <div className="e-title">暂无成员</div>
                  <div className="e-desc">
                    <Link href="/org/users/invite" style={{ color: '#6366f1' }}>邀请成员加入</Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sub-departments */}
          <div className="proto-card">
            <div className="proto-card-head">
              <div className="proto-card-title">子部门</div>
            </div>
            <div className="proto-card-body">
              {department.children?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {department.children.map((child: { id: string; name: string; userCount?: number; users: unknown[] }) => (
                    <Link
                      key={child.id}
                      href={`/org/departments/${child.id}`}
                      className="proto-list-row"
                      style={{ padding: '12px 16px', borderRadius: 8 }}
                    >
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'rgba(99,102,241,.12)', display: 'grid', placeItems: 'center', color: '#6366f1' }}>
                        <Building2 size={16} />
                      </div>
                      <div className="lr-main">
                        <div className="lr-title">{child.name}</div>
                        <div className="lr-meta">{child.userCount ?? 0} 成员</div>
                      </div>
                      <Users size={14} style={{ color: 'var(--text-tertiary)' }} />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="proto-empty" style={{ padding: 24 }}>
                  <GitFork className="e-icon" size={40} />
                  <div className="e-title">暂无子部门</div>
                  <div className="e-desc">点击右上角「新建子部门」创建下级</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Info + Permissions */}
        <div>
          {/* Department Info */}
          <div className="proto-card" style={{ marginBottom: 20 }}>
            <div className="proto-card-head">
              <div className="proto-card-title">部门信息</div>
            </div>
            <div className="proto-card-body" style={{ gap: 0 }}>
              <div className="proto-kv"><span className="k">部门名称</span><span className="v">{department.name}</span></div>
              <div className="proto-kv"><span className="k">层级 path</span><span className="v mono">{department.path || '/'}</span></div>
              <div className="proto-kv"><span className="k">上级部门</span><span className="v">{department.parentName || '顶级部门'}</span></div>
              <div className="proto-kv"><span className="k">成员数</span><span className="v mono">{department.users?.length ?? 0}</span></div>
              <div className="proto-kv"><span className="k">创建时间</span><span className="v mono">{department.createdAt ? new Date(department.createdAt).toLocaleDateString('zh-CN') : '-'}</span></div>
            </div>
          </div>

          {/* Data Permissions */}
          <div className="proto-card">
            <div className="proto-card-head">
              <div className="proto-card-title">数据权限</div>
            </div>
            <div className="proto-card-body">
              <div className="proto-t-sm proto-t-sec" style={{ lineHeight: 1.6 }}>
                部门负责人可见本部门及所有下级部门数据；普通成员仅见本人相关任务，同项目组成员任务互相可见。
              </div>
              <div className="proto-divider" />
              <div className="proto-t-xs proto-t-ter" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <Info size={13} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>path 用于 org-scope 回溯，跨部门指派经 canAssignTo 校验</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete button (secondary position, bottom right area) */}
      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
        <button className="proto-btn danger" onClick={() => setConfirmDeleteOpen(true)}>
          <Trash2 size={15} />删除部门
        </button>
      </div>

      {/* ── 编辑弹窗 ── */}
      {editOpen && (
        <>
          <div className="proto-modal-overlay" onClick={() => setEditOpen(false)} />
          <div className="proto-modal">
            <div className="proto-modal-head">
              <h3><Pencil size={16} style={{ color: '#6366f1' }} />编辑部门</h3>
              <button onClick={() => setEditOpen(false)} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 8, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <div className="proto-modal-body">
              <div className="proto-field">
                <label>部门名称 <span className="req">*</span></label>
                <input className="proto-input" value={editName} onChange={e => setEditName(e.target.value)} />
              </div>
              <div className="proto-field">
                <label>上级部门</label>
                <select className="proto-select" value={editParentId} onChange={e => setEditParentId(e.target.value)}>
                  <option value="">顶级部门</option>
                  {allDepts.filter((d) => d.id !== deptId).map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="proto-modal-foot">
              <button className="proto-btn ghost" onClick={() => setEditOpen(false)}>取消</button>
              <button className="proto-btn primary" onClick={handleSaveEdit} disabled={editSaving} style={editSaving ? { opacity: .5, cursor: 'not-allowed' } : {}}>
                {editSaving ? <><Loader2 size={14} className="animate-spin" />保存中...</> : '保存'}
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="删除部门"
        description="确定删除此部门？该操作不可撤销。"
        confirmLabel="确认删除"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  )
}
