'use client'

import { Fragment, useState, useEffect } from 'react'
import {
  Shield, Users, Lock, Plus, Trash2, X, AlertCircle, Loader2,
  Check, Minus,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useToast } from '@/hooks/use-toast'

/** 内置 5 角色：卡片顺序与矩阵列序固定，不可删除；company_head 权限只读 */
const BUILTIN_ROLE_ORDER = ['company_head', 'system_admin', 'dept_leader', 'project_owner', 'member']

/** 矩阵分组：按权限码前缀归入 4 组（与 seed.ts 22 码同源，页面不写死码表） */
const MATRIX_GROUPS: { label: string; prefixes: string[] }[] = [
  { label: '项目管理', prefixes: ['project'] },
  { label: '任务管理', prefixes: ['task'] },
  { label: '组织管理', prefixes: ['department', 'user', 'role'] },
  { label: '系统 / 日志', prefixes: ['system', 'logs'] },
]

const roleMeta: Record<string, { duty: string; scope: string }> = {
  company_head: { duty: '公司级立项终审（L3）、全局跨部门指派与审核，全部 22 权限码自然放行。', scope: '全部' },
  system_admin: { duty: '组织架构 / 权限 / 审计运维，13 码运维子集，不执行业务写操作。', scope: '全部（审计只读）' },
  dept_leader: { duty: '本部门及下级部门的管理与审批，立项 L1/L2 审批人。', scope: '本部门 + 下级' },
  project_owner: { duty: '项目内全部任务 / 成员 / 审核的终审与编排，任务审核终审人。', scope: '所负责项目' },
  member: { duty: '执行被指派任务，可发起项目创建（走三级审批），不可指派 / 审核 / 删除。', scope: '本人相关' },
}

interface RoleRow {
  id: string
  name: string
  code: string
  permissions: { id: string; code: string; name: string }[]
  userCount: number
}

interface Perm { id: string; code: string; name: string }

export default function RolesPage() {
  const { toast } = useToast()
  const [roles, setRoles] = useState<RoleRow[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showPermissionDialog, setShowPermissionDialog] = useState<string | null>(null)
  const [allPermissions, setAllPermissions] = useState<Perm[]>([])
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({})

  // Create form
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')

  const [deleteRoleId, setDeleteRoleId] = useState<string | null>(null)

  useEffect(() => {
    loadRoles()
    loadPermissions()
  }, [])

  async function loadRoles() {
    const res = await fetch('/api/v1/roles')
    const json = await res.json()
    const rolesData: RoleRow[] = json.data || []
    // 内置角色按固定序，自定义角色排后
    rolesData.sort((a, b) => {
      const ia = BUILTIN_ROLE_ORDER.indexOf(a.code)
      const ib = BUILTIN_ROLE_ORDER.indexOf(b.code)
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib)
    })
    setRoles(rolesData)

    const permMap: Record<string, string[]> = {}
    rolesData.forEach((r) => {
      permMap[r.id] = (r.permissions || []).map((p) => p.id)
    })
    setRolePermissions(permMap)
    setLoading(false)
  }

  async function loadPermissions() {
    const res = await fetch('/api/v1/roles/permissions')
    const json = await res.json()
    setAllPermissions(json.data || [])
  }

  async function handleCreate() {
    if (!newName.trim() || !newCode.trim()) {
      setCreateError('请填写角色名称和代码')
      return
    }
    setCreateLoading(true)
    setCreateError('')
    const res = await fetch('/api/v1/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), code: newCode.trim() }),
    })
    if (res.ok) {
      setShowCreate(false)
      setNewName('')
      setNewCode('')
      toast('success', '角色已创建')
      loadRoles()
    } else {
      const json = await res.json()
      setCreateError(json.message || '创建失败')
    }
    setCreateLoading(false)
  }

  async function handleDelete() {
    if (!deleteRoleId) return
    const res = await fetch(`/api/v1/roles/${deleteRoleId}`, { method: 'DELETE' })
    if (res.ok) {
      toast('success', '角色已删除')
    } else {
      const json = await res.json().catch(() => null)
      toast('error', json?.message || '删除失败')
    }
    setDeleteRoleId(null)
    loadRoles()
  }

  async function togglePermission(role: RoleRow, permId: string) {
    if (role.code === 'company_head') return // 超管持全部权限，只读
    const current = rolePermissions[role.id] || []
    const updated = current.includes(permId)
      ? current.filter((id) => id !== permId)
      : [...current, permId]

    setRolePermissions((prev) => ({ ...prev, [role.id]: updated }))

    const res = await fetch(`/api/v1/roles/${role.id}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissionIds: updated }),
    })
    if (!res.ok) {
      // 保存失败回滚本地勾选，避免 UI 与后端漂移
      setRolePermissions((prev) => ({ ...prev, [role.id]: current }))
      const json = await res.json().catch(() => null)
      toast('error', json?.message || '权限保存失败')
    }
  }

  const groupedPermissions = allPermissions.reduce(
    (acc: Record<string, Perm[]>, perm) => {
      const prefix = perm.code.split(':')[0]
      if (!acc[prefix]) acc[prefix] = []
      acc[prefix].push(perm)
      return acc
    },
    {}
  )

  /** 矩阵行：按 MATRIX_GROUPS 把真实权限码分桶（数据驱动，勾选后实时联动） */
  const matrixRows = MATRIX_GROUPS.map((g) => ({
    label: g.label,
    perms: g.prefixes.flatMap((p) => groupedPermissions[p] || []),
  })).filter((g) => g.perms.length > 0)

  if (loading) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ width: 32, height: 32, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }} />
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 1280, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>角色权限</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{roles.length} 角色 × {allPermissions.length} 权限码矩阵，company_head 持全部</div>
        </div>
        <button className="proto-btn primary" onClick={() => setShowCreate(true)}>
          <Plus size={15} />新建角色
        </button>
      </div>

      {/* Create Role Form */}
      {showCreate && (
        <div className="proto-card" style={{ padding: 20, marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>新建角色</h2>
            <button onClick={() => { setShowCreate(false); setCreateError('') }} style={{ width: 34, height: 34, display: 'grid', placeItems: 'center', borderRadius: 8, color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>
          {createError && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', marginBottom: 16, borderRadius: 8, background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#fca5a5', fontSize: 13 }}>
              <AlertCircle size={16} />{createError}
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            <div className="proto-field">
              <label>角色名称</label>
              <input className="proto-input" value={newName} onChange={e => setNewName(e.target.value)} placeholder="如：项目负责人" />
            </div>
            <div className="proto-field">
              <label>角色代码</label>
              <input className="proto-input proto-mono" value={newCode} onChange={e => setNewCode(e.target.value)} placeholder="如：project_owner" />
            </div>
          </div>
          <button className="proto-btn primary" onClick={handleCreate} disabled={createLoading} style={createLoading ? { opacity: .5, cursor: 'not-allowed' } : {}}>
            {createLoading ? <><Loader2 size={14} className="animate-spin" />创建中...</> : <><Plus size={14} />创建</>}
          </button>
        </div>
      )}

      {/* Role Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16, marginBottom: 28 }}>
        {roles.map((role) => {
          const meta = roleMeta[role.code] || { duty: '自定义角色', scope: '—' }
          const permCount = role.permissions?.length ?? 0
          const isBuiltin = BUILTIN_ROLE_ORDER.includes(role.code)
          const isSuper = role.code === 'company_head'
          return (
            <div key={role.id} className="proto-role-card">
              <div className="rc-head">
                <div className="rc-name">{role.name}</div>
                <span className="rc-code">{role.code}</span>
              </div>
              <div className="rc-duty">{meta.duty}</div>
              <div className="rc-meta" style={{ marginBottom: 10 }}>
                <span><b>权限码</b> {permCount} / {allPermissions.length}</span>
                <span><b>数据范围</b> {meta.scope}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 10 }}>
                <Users size={12} />{role.userCount || 0} 用户
                <Lock size={12} />{permCount} 权限
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setShowPermissionDialog(showPermissionDialog === role.id ? null : role.id)}
                  className="proto-btn ghost sm"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  {showPermissionDialog === role.id ? '收起权限' : isSuper ? '查看权限' : '管理权限'}
                </button>
                {!isBuiltin && (
                  <button
                    onClick={() => setDeleteRoleId(role.id)}
                    className="proto-btn ghost sm"
                    style={{ color: '#f87171' }}
                    title="删除角色"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {/* Inline Permission Panel */}
              {showPermissionDialog === role.id && (
                <div style={{ marginTop: 12, padding: 12, borderRadius: 8, background: 'var(--bg-raised)' }}>
                  {isSuper && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 8 }}>
                      <Lock size={12} />超管默认持全部权限码，不可修改
                    </div>
                  )}
                  {Object.entries(groupedPermissions).map(([group, perms]) => (
                    <div key={group} style={{ marginBottom: 12 }}>
                      <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: 6 }}>
                        {group}
                      </p>
                      {perms.map((perm) => (
                        <label key={perm.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', cursor: isSuper ? 'not-allowed' : 'pointer', fontSize: 12, opacity: isSuper ? 0.7 : 1 }}>
                          <input
                            type="checkbox"
                            checked={(rolePermissions[role.id] || []).includes(perm.id)}
                            disabled={isSuper}
                            onChange={() => togglePermission(role, perm.id)}
                            style={{ accentColor: '#6366f1' }}
                          />
                          <span style={{ flex: 1, color: 'var(--text-primary)' }}>{perm.name}</span>
                          <span className="proto-mono proto-t-xs proto-t-ter">{perm.code}</span>
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {roles.length === 0 && (
          <div className="proto-empty" style={{ gridColumn: '1 / -1', padding: 48 }}>
            <Shield className="e-icon" size={40} />
            <div className="e-title">暂无角色</div>
            <div className="e-desc">点击「新建角色」创建第一个角色</div>
          </div>
        )}
      </div>

      {/* Permission Matrix Table（数据驱动：行=真实权限码，列=角色，与上方勾选实时联动） */}
      <div className="proto-card">
        <div className="proto-card-head">
          <div className="proto-card-title">权限码矩阵</div>
          <span className="proto-t-xs proto-t-ter">命中可执行，company_head 自然放行全部</span>
        </div>
        <div className="proto-card-body" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="proto-matrix">
            <thead>
              <tr>
                <th>权限码</th>
                {roles.map((r) => (
                  <th key={r.id}>{r.code}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrixRows.map((group) => (
                <Fragment key={group.label}>
                  <tr className="grp">
                    <td colSpan={roles.length + 1}>{group.label}</td>
                  </tr>
                  {group.perms.map((perm) => (
                    <tr key={perm.id}>
                      <td>{perm.code}</td>
                      {roles.map((r) => {
                        const hasPerm = (rolePermissions[r.id] || []).includes(perm.id)
                        return (
                          <td key={r.id} className={hasPerm ? 'yes' : 'no'}>
                            {hasPerm ? <Check size={16} /> : <Minus size={16} />}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteRoleId}
        title="删除角色"
        description="确定删除此角色？已分配该角色的用户将失去对应权限。"
        confirmLabel="确认删除"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteRoleId(null)}
      />
    </div>
  )
}
