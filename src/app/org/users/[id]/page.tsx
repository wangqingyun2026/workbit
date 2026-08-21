'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Shield, Pencil, UserX, UserCheck,
  Clock, X, AlertCircle, CheckCircle2, Loader2, ListChecks, Users, AlarmClock,
  FolderKanban, Folder, ChevronRight,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

// Avatar color from user id hash
function avatarColor(id: string): string {
  const colors = ['proto-ava-c1', 'proto-ava-c2', 'proto-ava-c3', 'proto-ava-c4', 'proto-ava-c5', 'proto-ava-c6']
  let hash = 0
  for (let i = 0; i < id.length; i++) { hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0 }
  return colors[Math.abs(hash) % colors.length]
}

const roleMeta: Record<string, { duty: string; scope: string }> = {
  company_head: { duty: '公司级立项终审，全局跨部门指派与审核', scope: '全部' },
  system_admin: { duty: '组织 / 权限 / 审计运维，不执行业务写', scope: '全部（审计只读）' },
  dept_leader: { duty: '本部门及下级管理与审批，立项 L1/L2', scope: '本部门 + 下级' },
  project_owner: { duty: '项目内任务 / 成员 / 审核终审', scope: '所负责项目' },
  member: { duty: '执行任务，可发起项目创建（走审批）', scope: '本人相关' },
}

export default function UserDetailPage() {
  const params = useParams()
  const userId = params.id as string
  const { toast } = useToast()

  const [userData, setUserData] = useState<{
  id: string; name: string; email: string; phone?: string; position?: string
  departmentId?: string; department?: { id: string; name: string }
  status: string; avatar?: string
  roles?: { id: string; name: string; code: string; permissions?: { id: string; code: string }[] }[]
  projects?: { id: string; name: string; status: string; role?: string }[]
  ownedTasks?: number; collabTasks?: number; completedTasks?: number; overdueTasks?: number
  recentLogs?: { id: string; action: string; createdAt: string }[]; _count?: { ownedTasks: number; collabTasks: number; completedTasks: number; overdueTasks: number }
  createdAt?: string
} | null>(null)
  const [roles, setRoles] = useState<{ id: string; name: string }[]>([])
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(true)

  // Edit modal
  const [editOpen, setEditOpen] = useState(false)
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editPosition, setEditPosition] = useState('')
  const [editDeptId, setEditDeptId] = useState('')
  const [editRoleIds, setEditRoleIds] = useState<string[]>([])
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false)

  useEffect(() => {
    async function load() {
      const [userRes, rolesRes, deptsRes] = await Promise.all([
        fetch(`/api/v1/users/${userId}`),
        fetch('/api/v1/roles'),
        fetch('/api/v1/departments'),
      ])
      const u = (await userRes.json()).data
      setUserData(u)
      setRoles((await rolesRes.json()).data || [])
      setDepartments((await deptsRes.json()).data || [])

      setEditName(u?.name || '')
      setEditPhone(u?.phone || '')
      setEditPosition(u?.position || '')
      setEditDeptId(u?.departmentId || '')
      setEditRoleIds(u?.roles?.map((r: { id: string }) => r.id) || [])

      setLoading(false)
    }
    load()
  }, [userId])

  function openEdit() {
    if (!userData) return
    setEditName(userData.name || '')
    setEditPhone(userData.phone || '')
    setEditPosition(userData.position || '')
    setEditDeptId(userData.departmentId || '')
    setEditRoleIds(userData.roles?.map((r: { id: string }) => r.id) || [])
    setEditError('')
    setEditOpen(true)
  }

  async function handleSaveEdit() {
    if (!editName.trim()) { setEditError('请填写姓名'); return }
    if (!editDeptId) { setEditError('请选择所属部门'); return }
    setEditSaving(true)
    setEditError('')
    try {
      const res = await fetch(`/api/v1/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          phone: editPhone,
          position: editPosition,
          departmentId: editDeptId,
          roleIds: editRoleIds,
        }),
      })
      if (res.ok) {
        setEditOpen(false)
        const userRes = await fetch(`/api/v1/users/${userId}`)
        setUserData((await userRes.json()).data)
        toast('success', '用户已更新')
      } else {
        const json = await res.json()
        setEditError(json.message || '保存失败')
      }
    } catch {
      setEditError('网络错误')
    } finally {
      setEditSaving(false)
    }
  }

  async function handleToggleStatus() {
    setConfirmDisableOpen(false)
    const newStatus = userData?.status === 'active' ? 'disabled' : 'active'
    const res = await fetch(`/api/v1/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    })
    if (res.ok) {
      const userRes = await fetch(`/api/v1/users/${userId}`)
      setUserData((await userRes.json()).data)
      toast('success', newStatus === 'active' ? '用户已启用' : '用户已停用')
    } else {
      const json = await res.json()
      toast('error', json.message || '操作失败')
    }
  }

  if (loading) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ width: 32, height: 32, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
      </div>
    )
  }

  if (!userData) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>用户不存在</p>
        <Link href="/org" style={{ color: '#6366f1', fontSize: 13, marginTop: 8, display: 'inline-block' }}>
          返回组织架构
        </Link>
      </div>
    )
  }

  const primaryRole = userData.roles?.[0]
  const primaryRoleMeta = primaryRole ? roleMeta[primaryRole.code] : null
  const permCount = primaryRole?.permissions?.length ?? 0

  return (
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/org" style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
              <ArrowLeft size={18} />
            </Link>
            <div className={`proto-ava md ${avatarColor(userData.id)}`}>
              {userData.name?.charAt(0) || '?'}
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>{userData.name}</h1>
                {primaryRole && <span className="proto-tag accent"><span className="dot"></span>{primaryRole.name}</span>}
                <span className={`proto-tag ${userData.status === 'active' ? 't-completed' : 't-danger'}`}>
                  <span className="dot"></span>{userData.status === 'active' ? 'active' : 'disabled'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                {userData.department?.name || '未分配'} · {userData.email}
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="proto-btn secondary" onClick={openEdit}>
            <Pencil size={15} />编辑
          </button>
          <button
            className="proto-btn danger"
            onClick={() => (userData.status === 'active' ? setConfirmDisableOpen(true) : handleToggleStatus())}
          >
            {userData.status === 'active' ? <><UserX size={15} />停用</> : <><UserCheck size={15} />启用</>}
          </button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="proto-metrics" style={{ marginBottom: 24 }}>
        <div className="proto-metric">
          <div className="label"><ListChecks size={13} />负责任务</div>
          <div className="value">{userData._count?.ownedTasks ?? 0}</div>
        </div>
        <div className="proto-metric">
          <div className="label"><Users size={13} />协作任务</div>
          <div className="value">{userData._count?.collabTasks ?? 0}</div>
        </div>
        <div className="proto-metric">
          <div className="label"><CheckCircle2 size={13} />已完成</div>
          <div className="value" style={{ color: '#22c55e' }}>{userData._count?.completedTasks ?? 0}</div>
        </div>
        <div className="proto-metric">
          <div className="label"><AlarmClock size={13} />逾期</div>
          <div className="value">{userData._count?.overdueTasks ?? 0}</div>
        </div>
      </div>

      <div className="proto-col-2-1">
        {/* Left Column: Basic Info + Projects */}
        <div>
          {/* Basic Info */}
          <div className="proto-card" style={{ marginBottom: 20 }}>
            <div className="proto-card-head">
              <div className="proto-card-title">基本信息</div>
            </div>
            <div className="proto-card-body" style={{ gap: 0 }}>
              <div className="proto-kv"><span className="k">姓名</span><span className="v">{userData.name}</span></div>
              <div className="proto-kv"><span className="k">邮箱</span><span className="v mono">{userData.email}</span></div>
              <div className="proto-kv">
                <span className="k">部门</span>
                <span className="v">
                  {userData.department ? (
                    <Link href={`/org/departments/${userData.department.id}`} style={{ color: '#6366f1' }}>
                      {userData.department.name}
                    </Link>
                  ) : '未分配'}
                </span>
              </div>
              <div className="proto-kv"><span className="k">系统角色</span><span className="v">{primaryRole?.name || '-'}</span></div>
              <div className="proto-kv"><span className="k">职位</span><span className="v">{userData.position || '-'}</span></div>
              <div className="proto-kv"><span className="k">手机</span><span className="v mono">{userData.phone || '-'}</span></div>
              <div className="proto-kv">
                <span className="k">状态</span>
                <span className="v">
                  <span className={`proto-tag ${userData.status === 'active' ? 't-completed' : 't-danger'}`}>
                    <span className="dot"></span>{userData.status === 'active' ? 'active' : 'disabled'}
                  </span>
                </span>
              </div>
              <div className="proto-kv">
                <span className="k">加入时间</span>
                <span className="v mono">{userData.createdAt ? new Date(userData.createdAt).toLocaleDateString('zh-CN') : '-'}</span>
              </div>
            </div>
          </div>

          {/* Participated Projects */}
          <div className="proto-card">
            <div className="proto-card-head">
              <div className="proto-card-title">参与项目</div>
              <span className="proto-pill">{userData.projects?.length ?? 0}</span>
            </div>
            <div className="proto-card-body" style={{ padding: 0 }}>
              {(userData.projects?.length ?? 0) > 0 ? (
                userData.projects!.map((p: { id: string; name: string; status: string; role?: string }) => (
                  <Link key={p.id} href={`/projects/${p.id}`} className="proto-list-row">
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'grid', placeItems: 'center', color: '#fff' }}>
                      <FolderKanban size={16} />
                    </div>
                    <div className="lr-main">
                      <div className="lr-title">{p.name}</div>
                      <div className="lr-meta">{p.role === 'owner' ? '项目负责人 owner' : '成员 member'}</div>
                    </div>
                    <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />
                  </Link>
                ))
              ) : (
                <div className="proto-empty" style={{ padding: 24 }}>
                  <Folder className="e-icon" size={40} />
                  <div className="e-title">暂无参与项目</div>
                  <div className="e-desc">该用户尚未被加入任何项目</div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Permissions + Recent Actions */}
        <div>
          {/* Permission Info */}
          <div className="proto-card" style={{ marginBottom: 20 }}>
            <div className="proto-card-head">
              <div className="proto-card-title">权限说明</div>
            </div>
            <div className="proto-card-body">
              <div className="proto-t-sm proto-t-sec" style={{ lineHeight: 1.6 }}>
                {primaryRoleMeta?.duty || '暂无角色分配'}
              </div>
              <div className="proto-divider" />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="proto-t-sm">权限码</span>
                <span className="proto-pill">{permCount} / 22</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <span className="proto-t-sm">数据范围</span>
                <span className="proto-t-sm proto-t-sec">{primaryRoleMeta?.scope || '—'}</span>
              </div>
              <div className="proto-divider" />
              <Link href="/org/roles" className="proto-btn ghost sm" style={{ justifyContent: 'flex-start', padding: '4px 2px' }}>
                <Shield size={14} />查看完整权限矩阵
              </Link>
            </div>
          </div>

          {/* Recent Actions */}
          <div className="proto-card">
            <div className="proto-card-head">
              <div className="proto-card-title">最近操作</div>
            </div>
            <div className="proto-card-body" style={{ padding: 0 }}>
              {(userData.recentLogs?.length ?? 0) > 0 ? (
                userData.recentLogs!.slice(0, 5).map((log: { id: string; action: string; createdAt: string }, i: number) => (
                  <div key={i} className="proto-list-row" style={{ cursor: 'default' }}>
                    <div className="lr-main">
                      <div className="lr-title">{log.action}</div>
                      <div className="lr-meta proto-mono">{log.createdAt ? new Date(log.createdAt).toLocaleString('zh-CN') : ''}</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="proto-empty" style={{ padding: 24 }}>
                  <Clock className="e-icon" size={40} />
                  <div className="e-title">暂无操作记录</div>
                  <div className="e-desc">用户操作将在此显示</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── 编辑弹窗 ── */}
      {editOpen && (
        <>
          <div className="proto-modal-overlay" onClick={() => setEditOpen(false)} />
          <div className="proto-modal">
            <div className="proto-modal-head">
              <h3><Pencil size={16} style={{ color: '#6366f1' }} />编辑用户</h3>
              <button onClick={() => setEditOpen(false)} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 8, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <div className="proto-modal-body">
              {editError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', marginBottom: 16, borderRadius: 8, background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#fca5a5', fontSize: 13 }}>
                  <AlertCircle size={16} />{editError}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="proto-field">
                  <label>姓名 <span className="req">*</span></label>
                  <input className="proto-input" value={editName} onChange={e => setEditName(e.target.value)} />
                </div>
                <div className="proto-field">
                  <label>职位</label>
                  <input className="proto-input" value={editPosition} onChange={e => setEditPosition(e.target.value)} placeholder="如：高级工程师" />
                </div>
              </div>
              <div className="proto-field">
                <label>邮箱</label>
                <input className="proto-input" value={userData.email} disabled style={{ opacity: .6 }} />
                <div className="helper">邮箱为登录账号，不可修改</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="proto-field">
                  <label>部门 <span className="req">*</span></label>
                  <select className="proto-select" value={editDeptId} onChange={e => setEditDeptId(e.target.value)}>
                    <option value="">选择部门</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <div className="helper">部门必填，调动后 org-scope 随之变化</div>
                </div>
                <div className="proto-field">
                  <label>系统角色</label>
                  <select
                    className="proto-select"
                    value={editRoleIds[0] || ''}
                    onChange={e => setEditRoleIds(e.target.value ? [e.target.value] : [])}
                  >
                    <option value="">无角色</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="proto-field">
                <label>手机</label>
                <input className="proto-input proto-mono" value={editPhone} onChange={e => setEditPhone(e.target.value)} placeholder="手机号" />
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
        open={confirmDisableOpen}
        title="停用用户"
        description={`确定停用 ${userData.name}？停用后该用户将无法登录，其待办任务需重新指派。`}
        confirmLabel="确认停用"
        variant="danger"
        onConfirm={handleToggleStatus}
        onCancel={() => setConfirmDisableOpen(false)}
      />
    </div>
  )
}
