'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  Briefcase,
  Shield,
  Calendar,
  Pencil,
  UserX,
  UserCheck,
  Clock,
  Hash,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from 'lucide-react'

export default function UserDetailPage() {
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string

  const [userData, setUserData] = useState<any>(null)
  const [roles, setRoles] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [editName, setEditName] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editPosition, setEditPosition] = useState('')
  const [editDeptId, setEditDeptId] = useState('')
  const [editStatus, setEditStatus] = useState('')
  const [editRoleIds, setEditRoleIds] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      const [userRes, rolesRes, deptsRes] = await Promise.all([
        fetch(`/api/v1/users/${userId}`),
        fetch('/api/v1/roles'),
        fetch('/api/v1/departments'),
      ])
      const userJson = await userRes.json()
      const rolesJson = await rolesRes.json()
      const deptsJson = await deptsRes.json()

      const u = userJson.data
      setUserData(u)
      setRoles(rolesJson.data || [])
      setDepartments(deptsJson.data || [])

      setEditName(u.name || '')
      setEditPhone(u.phone || '')
      setEditPosition(u.position || '')
      setEditDeptId(u.departmentId || '')
      setEditStatus(u.status || 'active')
      setEditRoleIds(u.roles?.map((r: any) => r.id) || [])

      setLoading(false)
    }
    load()
  }, [userId])

  async function handleSave() {
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/v1/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          phone: editPhone,
          position: editPosition,
          departmentId: editDeptId || null,
          status: editStatus,
          roleIds: editRoleIds,
        }),
      })
      if (res.ok) {
        setEditMode(false)
        // Reload
        const userRes = await fetch(`/api/v1/users/${userId}`)
        const json = await userRes.json()
        setUserData(json.data)
      } else {
        const json = await res.json()
        setError(json.error || '保存失败')
      }
    } catch {
      setError('网络错误')
    } finally {
      setSaving(false)
    }
  }

  function toggleRole(roleId: string) {
    setEditRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    )
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  if (!userData) {
    return (
      <div className="p-6 text-center">
        <p className="text-[#94a3b8]">用户不存在</p>
        <Link href="/org" className="text-indigo-400 hover:text-indigo-300 text-sm mt-2 inline-block">
          返回组织架构
        </Link>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <Link href="/org" className="text-[#64748b] hover:text-[#94a3b8] transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center flex-shrink-0">
              <span className="text-lg font-bold text-white">
                {userData.name?.charAt(0) || '?'}
              </span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#f1f5f9]">{userData.name}</h1>
              <p className="text-sm text-[#64748b] mt-0.5">{userData.email}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {editMode ? (
            <>
              <button
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    保存
                  </>
                )}
              </button>
              <button
                onClick={() => setEditMode(false)}
                className="px-4 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
              >
                取消
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditMode(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
            >
              <Pencil size={16} />
              编辑
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {/* Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Basic Info */}
        <div className="lg:col-span-2 rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-5 flex items-center gap-2">
            <Shield size={18} className="text-indigo-400" />
            基本信息
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">姓名</label>
              {editMode ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                />
              ) : (
                <p className="text-sm text-[#e2e8f0]">{userData.name}</p>
              )}
            </div>
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">邮箱</label>
              <p className="text-sm text-[#e2e8f0] flex items-center gap-1.5">
                <Mail size={14} className="text-[#475569]" />
                {userData.email}
              </p>
            </div>
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">电话</label>
              {editMode ? (
                <input
                  type="text"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                />
              ) : (
                <p className="text-sm text-[#e2e8f0] flex items-center gap-1.5">
                  <Phone size={14} className="text-[#475569]" />
                  {userData.phone || '-'}
                </p>
              )}
            </div>
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">职位</label>
              {editMode ? (
                <input
                  type="text"
                  value={editPosition}
                  onChange={(e) => setEditPosition(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                />
              ) : (
                <p className="text-sm text-[#e2e8f0] flex items-center gap-1.5">
                  <Briefcase size={14} className="text-[#475569]" />
                  {userData.position || '-'}
                </p>
              )}
            </div>
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">部门</label>
              {editMode ? (
                <div className="relative">
                  <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                  <select
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                  >
                    <option value="">未分配</option>
                    {departments.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none" />
                </div>
              ) : (
                <p className="text-sm text-[#e2e8f0] flex items-center gap-1.5">
                  <Building2 size={14} className="text-[#475569]" />
                  {userData.department?.name || '未分配'}
                </p>
              )}
            </div>
            <div>
              <label className="text-xs text-[#64748b] mb-1.5 block">状态</label>
              {editMode ? (
                <div className="relative">
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                  >
                    <option value="active">活跃</option>
                    <option value="disabled">禁用</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none" />
                </div>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    userData.status === 'active'
                      ? 'bg-green-500/10 text-green-400'
                      : 'bg-red-500/10 text-red-400'
                  }`}
                >
                  {userData.status === 'active' ? (
                    <UserCheck size={12} />
                  ) : (
                    <UserX size={12} />
                  )}
                  {userData.status === 'active' ? '活跃' : '禁用'}
                </span>
              )}
            </div>
          </div>
          <div className="mt-4">
            <label className="text-xs text-[#64748b] mb-1.5 block">注册时间</label>
            <p className="text-sm text-[#e2e8f0] flex items-center gap-1.5">
              <Clock size={14} className="text-[#475569]" />
              {new Date(userData.createdAt).toLocaleString('zh-CN')}
            </p>
          </div>
        </div>

        {/* Roles */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-5 flex items-center gap-2">
            <Shield size={18} className="text-indigo-400" />
            角色权限
          </h2>
          {editMode ? (
            <div className="space-y-2">
              {roles.map((role: any) => (
                <label
                  key={role.id}
                  className={`flex items-center gap-3 p-2.5 rounded-lg cursor-pointer transition-colors ${
                    editRoleIds.includes(role.id)
                      ? 'bg-indigo-500/10 border border-indigo-500/30'
                      : 'bg-[#252833] border border-transparent hover:border-[#333847]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={editRoleIds.includes(role.id)}
                    onChange={() => toggleRole(role.id)}
                    className="rounded bg-[#0f1117] border-[#333847] text-indigo-500 focus:ring-indigo-500"
                  />
                  <div className="flex-1">
                    <p className="text-sm text-[#e2e8f0]">{role.name}</p>
                    <p className="text-xs text-[#475569]">{role.code}</p>
                  </div>
                </label>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {userData.roles?.length > 0 ? (
                userData.roles.map((role: any) => (
                  <div
                    key={role.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg bg-[#252833]"
                  >
                    <Shield size={14} className="text-indigo-400" />
                    <div>
                      <p className="text-sm text-[#e2e8f0]">{role.name}</p>
                      <p className="text-xs text-[#475569] font-mono">{role.code}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#475569] py-4 text-center">暂无角色</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
