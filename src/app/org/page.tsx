'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import DeptTree from '@/components/org/DeptTree'
import UserTable from '@/components/org/UserTable'
import { useToast } from '@/hooks/use-toast'
import { Network, Users, ShieldCheck, GitFork, UserPlus, X, Plus, Loader2, AlertCircle, Info } from 'lucide-react'

type Tab = 'dept' | 'user' | 'role'

export default function OrgPage() {
  const { toast } = useToast()
  const [tab, setTab] = useState<Tab>('dept')

  /* -- 部门树选择 → 右侧详情 -- */
  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null)
  const [selectedDept, setSelectedDept] = useState<{
  id: string; name: string; parentId?: string | null; path?: string
  userCount?: number; childCount?: number
  users?: { id: string; name: string; email: string }[]
  children?: { id: string; name: string; userCount?: number }[]
  createdAt?: string; parentName?: string
} | null>(null)
  const [deptDetailLoading, setDeptDetailLoading] = useState(false)

  useEffect(() => {
    if (!selectedDeptId) { setSelectedDept(null); return }
    setDeptDetailLoading(true)
    fetch(`/api/v1/departments/${selectedDeptId}`)
      .then(r => r.json())
      .then(j => { setSelectedDept(j.data); setDeptDetailLoading(false) })
      .catch(() => setDeptDetailLoading(false))
  }, [selectedDeptId])

  /* -- 新建部门弹窗 -- */
  const [newDeptOpen, setNewDeptOpen] = useState(false)
  const [deptName, setDeptName] = useState('')
  const [deptParentId, setDeptParentId] = useState('')
  const [deptSaving, setDeptSaving] = useState(false)
  const [departments, setDepartments] = useState<{ id: string; name: string; parentId?: string | null; path?: string }[]>([])

  async function loadDepartments() {
    const res = await fetch('/api/v1/departments')
    const json = await res.json()
    setDepartments(json.data || [])
  }

  function openNewDept() {
    setNewDeptOpen(true)
    setDeptName('')
    setDeptParentId('')
    loadDepartments()
  }

  async function handleCreateDept() {
    if (!deptName.trim()) return
    setDeptSaving(true)
    const body: Record<string, unknown> = { name: deptName.trim(), parentId: deptParentId || null }
    const res = await fetch('/api/v1/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) {
      toast('success', '部门已创建')
      setNewDeptOpen(false)
      setDeptName('')
      setDeptParentId('')
      loadDepartments()
    } else {
      const json = await res.json()
      toast('error', json.message || '创建失败')
    }
    setDeptSaving(false)
  }

  /* -- 邀请用户弹窗 -- */
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [inviteDeptId, setInviteDeptId] = useState('')
  const [inviteRoleId, setInviteRoleId] = useState('')
  const [inviteSaving, setInviteSaving] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [inviteDepts, setInviteDepts] = useState<{ id: string; name: string }[]>([])
  const [inviteRoles, setInviteRoles] = useState<{ id: string; name: string }[]>([])

  function openInvite() {
    setInviteOpen(true)
    setInviteError('')
    setInviteEmail('')
    setInviteName('')
    setInviteDeptId('')
    setInviteRoleId('')
    Promise.all([
      fetch('/api/v1/departments').then(r => r.json()),
      fetch('/api/v1/roles').then(r => r.json()),
    ]).then(([dj, rj]) => {
      setInviteDepts(dj.data || [])
      setInviteRoles(rj.data || [])
    })
  }

  function validateInvite(): string | null {
    if (!inviteEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) return '请填写有效的邮箱地址'
    if (!inviteName.trim()) return '请填写姓名'
    if (!inviteDeptId) return '请选择所属部门'
    return null
  }

  async function handleInvite() {
    const err = validateInvite()
    if (err) { setInviteError(err); return }
    setInviteError('')
    setInviteSaving(true)
    const body: Record<string, unknown> = {
      email: inviteEmail.trim(),
      name: inviteName.trim(),
      password: '123456',
      departmentId: inviteDeptId,
    }
    if (inviteRoleId) body.roleIds = [inviteRoleId]
    const res = await fetch('/api/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) {
      toast('success', '用户已邀请')
      setInviteOpen(false)
    } else {
      const json = await res.json()
      toast('error', json.message || '邀请失败')
    }
    setInviteSaving(false)
  }

  /* -- Role cards data -- */
  const [roles, setRoles] = useState<{ id: string; name: string; code: string; permissions?: { id: string; code: string }[] }[]>([])
  useEffect(() => {
    fetch('/api/v1/roles').then(r => r.json()).then(j => setRoles(j.data || []))
  }, [])

  const roleMeta: Record<string, { duty: string; scope: string }> = {
    company_head: { duty: '公司级立项终审（L3）、全局跨部门指派与审核，全部 22 权限码自然放行。', scope: '全部' },
    system_admin: { duty: '组织架构 / 权限 / 审计运维，13 码运维子集，不执行业务写操作。', scope: '全部（审计只读）' },
    dept_leader: { duty: '本部门及下级部门的管理与审批，立项 L1/L2 审批人。', scope: '本部门 + 下级' },
    project_owner: { duty: '项目内全部任务 / 成员 / 审核的终审与编排，任务审核终审人。', scope: '所负责项目' },
    member: { duty: '执行被指派任务，可发起项目创建（走三级审批），不可指派 / 审核 / 删除。', scope: '本人相关' },
  }

  /* ── 渲染 ── */
  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'dept', label: '部门架构', icon: <Network size={14} /> },
    { key: 'user', label: '用户管理', icon: <Users size={14} /> },
    { key: 'role', label: '角色权限', icon: <ShieldCheck size={14} /> },
  ]

  return (
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      {/* 页头 */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>组织架构</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>部门层级、用户与角色权限，上级可见下级数据</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="proto-btn secondary" onClick={openNewDept}>
            <GitFork size={15} />新建部门
          </button>
          <button className="proto-btn primary" onClick={openInvite}>
            <UserPlus size={15} />邀请用户
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="proto-tabs">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`proto-tab ${tab === t.key ? 'active' : ''}`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'dept' && (
        <div className="proto-col-2-1">
          <DeptTree selectedId={selectedDeptId || undefined} onSelect={setSelectedDeptId} />
          <div className="proto-card">
            <div className="proto-card-head">
              <div className="proto-card-title">部门详情</div>
              {selectedDept && <span className="proto-tag accent"><span className="dot"></span>选中</span>}
            </div>
            <div className="proto-card-body" style={{ gap: 0 }}>
              {deptDetailLoading ? (
                <div style={{ padding: 24, textAlign: 'center' }}>
                  <div style={{ width: 24, height: 24, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', margin: '0 auto' }} />
                </div>
              ) : selectedDept ? (
                <>
                  <div className="proto-kv"><span className="k">部门名称</span><span className="v">{selectedDept.name}</span></div>
                  <div className="proto-kv"><span className="k">层级 path</span><span className="v mono">{selectedDept.path || '/'}</span></div>
                  <div className="proto-kv"><span className="k">上级部门</span><span className="v">{selectedDept.parentName || '顶级部门'}</span></div>
                  <div className="proto-kv"><span className="k">成员数</span><span className="v mono">{selectedDept.users?.length ?? 0}</span></div>
                  <div className="proto-kv"><span className="k">创建时间</span><span className="v mono">{selectedDept.createdAt ? new Date(selectedDept.createdAt).toLocaleDateString('zh-CN') : '-'}</span></div>
                </>
              ) : (
                <p style={{ fontSize: '12.5px', color: 'var(--text-tertiary)', padding: '12px 0' }}>点击左侧部门树查看详情</p>
              )}
            </div>
            {selectedDept && (
              <div className="proto-card-foot compact">
                <span className="proto-t-xs proto-t-ter">path 用于 org-scope 数据权限回溯</span>
                <Link href={`/org/departments/${selectedDept.id}`} className="proto-btn ghost sm" style={{ gap: 6 }}>
                  查看完整
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'user' && <UserTable />}

      {tab === 'role' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span className="proto-t-xs proto-t-ter">{roles.length} 角色 × 22 权限码摘要</span>
            <Link href="/org/roles" className="proto-btn secondary sm" style={{ gap: 6 }}>
              <ShieldCheck size={14} />查看完整矩阵
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {roles.map((role) => {
              const meta = roleMeta[role.code] || { duty: '', scope: '—' }
              const permCount = role.permissions?.length ?? 0
              return (
                <div key={role.id} className="proto-role-card">
                  <div className="rc-head">
                    <div className="rc-name">{role.name}</div>
                    <span className="rc-code">{role.code}</span>
                  </div>
                  <div className="rc-duty">{meta.duty}</div>
                  <div className="rc-meta">
                    <span><b>权限码</b> {permCount} / 22</span>
                    <span><b>数据范围</b> {meta.scope}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── 新建部门弹窗 ── */}
      {newDeptOpen && (
        <>
          <div className="proto-modal-overlay" onClick={() => setNewDeptOpen(false)} />
          <div className="proto-modal">
            <div className="proto-modal-head">
              <h3><GitFork size={16} style={{ color: '#6366f1' }} />新建部门</h3>
              <button onClick={() => setNewDeptOpen(false)} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 8, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <div className="proto-modal-body">
              <div className="proto-field">
                <label>部门名称 <span className="req">*</span></label>
                <input className="proto-input" value={deptName} onChange={e => setDeptName(e.target.value)} placeholder="如：区块链平台部" />
              </div>
              <div className="proto-field">
                <label>上级部门</label>
                <select className="proto-select" value={deptParentId} onChange={e => setDeptParentId(e.target.value)}>
                  <option value="">顶级部门</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}{d.path ? ` (${d.path})` : ''}</option>
                  ))}
                </select>
              </div>
              <div className="proto-t-xs proto-t-ter" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Info size={13} />新建后 path 自动按上级层级生成
              </div>
            </div>
            <div className="proto-modal-foot">
              <button className="proto-btn ghost" onClick={() => setNewDeptOpen(false)}>取消</button>
              <button className="proto-btn primary" onClick={handleCreateDept} disabled={deptSaving || !deptName.trim()} style={deptSaving || !deptName.trim() ? { opacity: .5, cursor: 'not-allowed' } : {}}>
                {deptSaving ? <><Loader2 size={14} className="animate-spin" />创建中...</> : <><Plus size={14} />创建</>}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── 邀请用户弹窗 ── */}
      {inviteOpen && (
        <>
          <div className="proto-modal-overlay" onClick={() => setInviteOpen(false)} />
          <div className="proto-modal">
            <div className="proto-modal-head">
              <h3><UserPlus size={16} style={{ color: '#6366f1' }} />邀请用户</h3>
              <button onClick={() => setInviteOpen(false)} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 8, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={16} />
              </button>
            </div>
            <div className="proto-modal-body">
              {inviteError && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', marginBottom: 16, borderRadius: 8, background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#fca5a5', fontSize: 13 }}>
                  <AlertCircle size={16} />{inviteError}
                </div>
              )}
              <div className="proto-field">
                <label>邮箱 <span className="req">*</span></label>
                <input className="proto-input" type="email" value={inviteEmail} onChange={e => { setInviteEmail(e.target.value); setInviteError('') }} placeholder="user@company.com" />
              </div>
              <div className="proto-field">
                <label>姓名 <span className="req">*</span></label>
                <input className="proto-input" value={inviteName} onChange={e => { setInviteName(e.target.value); setInviteError('') }} placeholder="姓名" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="proto-field">
                  <label>部门</label>
                  <select className="proto-select" value={inviteDeptId} onChange={e => setInviteDeptId(e.target.value)}>
                    <option value="">选择部门</option>
                    {inviteDepts.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="proto-field">
                  <label>系统角色</label>
                  <select className="proto-select" value={inviteRoleId} onChange={e => setInviteRoleId(e.target.value)}>
                    <option value="">默认角色</option>
                    {inviteRoles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="proto-t-xs proto-t-ter" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Info size={13} />邀请将发送登录链接至邮箱，用户首次登录设置密码
              </div>
            </div>
            <div className="proto-modal-foot">
              <button className="proto-btn ghost" onClick={() => setInviteOpen(false)}>取消</button>
              <button className="proto-btn primary" onClick={handleInvite} disabled={inviteSaving} style={inviteSaving ? { opacity: .5, cursor: 'not-allowed' } : {}}>
                {inviteSaving ? <><Loader2 size={14} className="animate-spin" />发送中...</> : <>发送邀请</>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
