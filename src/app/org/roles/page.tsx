'use client'

import { useState, useEffect } from 'react'
import {
  Shield,
  Users,
  Lock,
  Plus,
  Trash2,
  X,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

export default function RolesPage() {
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showPermissionDialog, setShowPermissionDialog] = useState<string | null>(null)
  const [allPermissions, setAllPermissions] = useState<any[]>([])
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({})

  // Create form
  const [newName, setNewName] = useState('')
  const [newCode, setNewCode] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [createError, setCreateError] = useState('')

  const [deleteRoleId, setDeleteRoleId] = useState<string | null>(null)

  // Permission editing

  useEffect(() => {
    loadRoles()
    loadPermissions()
  }, [])

  async function loadRoles() {
    const res = await fetch('/api/v1/roles')
    const json = await res.json()
    const rolesData = json.data || []
    setRoles(rolesData)

    // Build permission map
    const permMap: Record<string, string[]> = {}
    rolesData.forEach((r: any) => {
      permMap[r.id] = (r.permissions || []).map((p: any) => p.id)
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
      loadRoles()
    } else {
      const json = await res.json()
      setCreateError(json.error || '创建失败')
    }
    setCreateLoading(false)
  }

  async function handleDelete() {
    if (!deleteRoleId) return
    await fetch(`/api/v1/roles/${deleteRoleId}`, { method: 'DELETE' })
    setDeleteRoleId(null)
    loadRoles()
  }

  async function togglePermission(roleId: string, permId: string) {
    const current = rolePermissions[roleId] || []
    const updated = current.includes(permId)
      ? current.filter((id) => id !== permId)
      : [...current, permId]

    setRolePermissions((prev) => ({ ...prev, [roleId]: updated }))

    await fetch(`/api/v1/roles/${roleId}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissionIds: updated }),
    })
  }

  // Group permissions by prefix
  const groupedPermissions = allPermissions.reduce(
    (acc: Record<string, any[]>, perm: any) => {
      const prefix = perm.code.split(':')[0]
      if (!acc[prefix]) acc[prefix] = []
      acc[prefix].push(perm)
      return acc
    },
    {}
  )

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">角色管理</h1>
          <p className="text-sm text-[#64748b] mt-0.5">管理系统角色及其权限分配</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95"
        >
          <Plus size={16} />
          新建角色
        </button>
      </div>

      {/* Create Dialog */}
      {showCreate && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-[#f1f5f9]">新建角色</h2>
            <button
              onClick={() => { setShowCreate(false); setCreateError('') }}
              className="text-[#64748b] hover:text-[#94a3b8] transition-colors"
            >
              <X size={20} />
            </button>
          </div>
          {createError && (
            <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-destructive/100/10 border border-red-500/20 text-red-400 text-sm">
              <AlertCircle size={16} />
              {createError}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs text-[#64748b] mb-1.5">角色名称</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="如：项目负责人"
                className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-[#64748b] mb-1.5">角色代码</label>
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="如：project_owner"
                className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleCreate}
              disabled={createLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
            >
              {createLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              {createLoading ? '创建中...' : '创建'}
            </button>
          </div>
        </div>
      )}

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div
            key={role.id}
            className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5 hover:border-[#333847] transition-colors group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                  <Shield size={20} className="text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#f1f5f9]">{role.name}</h3>
                  <p className="text-xs text-[#475569] font-mono">{role.code}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setDeleteRoleId(role.id)}
                  className="p-1.5 text-[#475569] hover:text-red-400 transition-colors rounded"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-4 mb-4 text-xs text-[#64748b]">
              <span className="flex items-center gap-1">
                <Users size={12} />
                {role.userCount || 0} 用户
              </span>
              <span className="flex items-center gap-1">
                <Lock size={12} />
                {(role.permissions || []).length} 权限
              </span>
            </div>

            {/* Permissions Preview */}
            <div className="mb-3">
              <div className="flex flex-wrap gap-1">
                {(role.permissions || []).slice(0, 4).map((p: any) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400"
                  >
                    {p.code}
                  </span>
                ))}
                {(role.permissions || []).length > 4 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-[#252833] text-[#64748b]">
                    +{role.permissions.length - 4}
                  </span>
                )}
              </div>
            </div>

            {/* Manage Permissions Button */}
            <button
              onClick={() =>
                setShowPermissionDialog(
                  showPermissionDialog === role.id ? null : role.id
                )
              }
              className="w-full px-3 py-2 text-xs text-indigo-400 border border-indigo-500/20 rounded-lg hover:bg-indigo-500/10 transition-colors"
            >
              {showPermissionDialog === role.id ? '收起权限' : '管理权限'}
            </button>

            {/* Permission Panel */}
            {showPermissionDialog === role.id && (
              <div className="mt-4 p-4 rounded-lg bg-[#252833] space-y-4">
                {Object.entries(groupedPermissions).map(([group, perms]) => (
                  <div key={group}>
                    <p className="text-xs font-semibold text-[#64748b] uppercase mb-2">
                      {group}
                    </p>
                    <div className="space-y-1">
                      {perms.map((perm: any) => (
                        <label
                          key={perm.id}
                          className="flex items-center gap-2 py-1 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={(rolePermissions[role.id] || []).includes(perm.id)}
                            onChange={() => togglePermission(role.id, perm.id)}
                            className="rounded bg-[#0f1117] border-[#333847] text-indigo-500 focus:ring-indigo-500"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-[#e2e8f0]">{perm.name}</p>
                            <p className="text-xs text-[#475569] font-mono">
                              {perm.code}
                            </p>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {roles.length === 0 && (
          <div className="col-span-full text-center py-12">
            <Shield size={32} className="mx-auto text-[#333847] mb-3" />
            <p className="text-sm text-[#475569]">暂无角色</p>
            <button
              onClick={() => setShowCreate(true)}
              className="text-sm text-indigo-400 hover:text-indigo-300 mt-2 inline-block"
            >
              创建第一个角色
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deleteRoleId}
        title="删除角色"
        description="确定删除此角色？"
        confirmLabel="确认删除"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteRoleId(null)}
      />
    </div>
  )
}
