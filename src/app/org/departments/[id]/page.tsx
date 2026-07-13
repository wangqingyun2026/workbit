'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Building2,
  Users,
  Mail,
  Pencil,
  Trash2,
  ChevronRight,
  UserPlus,
  FolderTree,
  Shield,
  MapPin,
  Calendar,
  Briefcase,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useToast } from '@/hooks/use-toast'

export default function DepartmentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const deptId = params.id as string

  const [department, setDepartment] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editName, setEditName] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchDepartment()
  }, [deptId])

  async function fetchDepartment() {
    const res = await fetch(`/api/v1/departments/${deptId}`)
    const json = await res.json()
    setDepartment(json.data)
    setEditName(json.data?.name || '')
    setLoading(false)
  }

  async function handleSave() {
    if (!editName.trim()) return
    setSaving(true)
    await fetch(`/api/v1/departments/${deptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: editName }),
    })
    setEditMode(false)
    fetchDepartment()
    setSaving(false)
  }

  async function handleDelete() {
    setConfirmDeleteOpen(false)
    const res = await fetch(`/api/v1/departments/${deptId}`, { method: 'DELETE' })
    if (res.ok) {
      toast('success', '部门已删除')
      router.push('/org')
    } else {
      const json = await res.json()
      toast('error', json.error || '删除失败')
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
      </div>
    )
  }

  if (!department) {
    return (
      <div className="p-6 text-center">
        <p className="text-[#94a3b8]">部门不存在</p>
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
            <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
              <Building2 size={20} className="text-indigo-400" />
            </div>
            <div>
              {editMode ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="text-2xl font-bold bg-[#252833] border border-[#333847] rounded-lg px-3 py-1 text-[#f1f5f9] focus:outline-none focus:border-indigo-500"
                    autoFocus
                  />
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-500 rounded-md hover:bg-indigo-600 transition-colors"
                  >
                    {saving ? '保存中...' : '保存'}
                  </button>
                  <button
                    onClick={() => { setEditMode(false); setEditName(department.name) }}
                    className="px-3 py-1.5 text-xs text-[#94a3b8] hover:text-[#e2e8f0] transition-colors"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <h1 className="text-2xl font-bold text-[#f1f5f9]">{department.name}</h1>
              )}
              <p className="text-sm text-[#64748b] mt-0.5 flex items-center gap-2">
                <MapPin size={12} />
                {department.path || '/'}
                <span className="text-[#333847]">|</span>
                <span>第 {department.level} 级</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!editMode && (
            <>
              <button
                onClick={() => setEditMode(true)}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
              >
                <Pencil size={16} />
                编辑
              </button>
              <button
                onClick={() => setConfirmDeleteOpen(true)}
                className="inline-flex items-center gap-2 px-3 py-2 text-sm text-red-400 border border-red-500/20 rounded-lg hover:bg-destructive/100/10 transition-colors"
              >
                <Trash2 size={16} />
                删除
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Users size={16} className="text-indigo-400" />
            <span className="text-xs text-[#64748b]">部门成员</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{department.users?.length || 0}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <FolderTree size={16} className="text-purple-400" />
            <span className="text-xs text-[#64748b]">子部门</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">{department.children?.length || 0}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Shield size={16} className="text-blue-400" />
            <span className="text-xs text-[#64748b]">层级</span>
          </div>
          <p className="text-2xl font-bold text-[#f1f5f9]">Lv.{department.level}</p>
        </div>
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-4">
          <div className="flex items-center gap-2 mb-2">
            <Calendar size={16} className="text-green-400" />
            <span className="text-xs text-[#64748b]">创建时间</span>
          </div>
          <p className="text-sm font-medium text-[#f1f5f9]">
            {new Date(department.createdAt).toLocaleDateString('zh-CN')}
          </p>
        </div>
      </div>

      {/* Parent & Children */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Parent Department */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Building2 size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">上级部门</h2>
          </div>
          {department.parentName ? (
            <Link
              href={`/org/departments/${department.parentId}`}
              className="flex items-center gap-2 p-3 rounded-lg bg-[#252833] hover:bg-[#2a2d3a] transition-colors group"
            >
              <Building2 size={16} className="text-[#64748b] group-hover:text-indigo-400" />
              <span className="text-sm text-[#e2e8f0] group-hover:text-indigo-400">
                {department.parentName}
              </span>
              <ChevronRight size={14} className="ml-auto text-[#475569]" />
            </Link>
          ) : (
            <p className="text-sm text-[#475569] py-2">顶级部门</p>
          )}
        </div>

        {/* Child Departments */}
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="flex items-center gap-2 mb-4">
            <FolderTree size={18} className="text-purple-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">子部门</h2>
            <span className="text-xs text-[#64748b]">({department.children?.length || 0})</span>
          </div>
          {department.children?.length > 0 ? (
            <div className="space-y-2">
              {department.children.map((child: any) => (
                <Link
                  key={child.id}
                  href={`/org/departments/${child.id}`}
                  className="flex items-center justify-between p-3 rounded-lg bg-[#252833] hover:bg-[#2a2d3a] transition-colors group"
                >
                  <div className="flex items-center gap-2">
                    <FolderTree size={16} className="text-[#64748b] group-hover:text-purple-400" />
                    <span className="text-sm text-[#e2e8f0] group-hover:text-purple-400">
                      {child.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#64748b]">
                    <span className="flex items-center gap-1">
                      <Users size={12} />
                      {child.userCount || 0}
                    </span>
                    <ChevronRight size={14} />
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#475569] py-2">暂无子部门</p>
          )}
        </div>
      </div>

      {/* Members */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#252833] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-indigo-400" />
            <h2 className="text-lg font-semibold text-[#f1f5f9]">部门成员</h2>
            <span className="text-xs text-[#64748b]">({department.users?.length || 0})</span>
          </div>
          <Link
            href="/org/users/invite"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all"
          >
            <UserPlus size={14} />
            邀请成员
          </Link>
        </div>
        {department.users?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#252833]">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                    成员
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                    职位
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                    邮箱
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                    状态
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b] uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {department.users.map((user: any) => (
                  <tr
                    key={user.id}
                    className="border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/org/users/${user.id}`}
                        className="flex items-center gap-3 group"
                      >
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center flex-shrink-0">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt=""
                              className="w-8 h-8 rounded-full"
                            />
                          ) : (
                            <span className="text-xs font-medium text-indigo-400">
                              {user.name?.charAt(0) || '?'}
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-[#e2e8f0] group-hover:text-indigo-400 transition-colors">
                          {user.name}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-[#94a3b8] flex items-center gap-1">
                        <Briefcase size={12} />
                        {user.position || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-[#94a3b8] flex items-center gap-1">
                        <Mail size={12} />
                        {user.email}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          user.status === 'active'
                            ? 'bg-primary/100/10 text-green-400'
                            : 'bg-destructive/100/10 text-red-400'
                        }`}
                      >
                        {user.status === 'active' ? '活跃' : '禁用'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/org/users/${user.id}`}
                        className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                      >
                        查看详情
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-12 text-center">
            <Users size={32} className="mx-auto text-[#333847] mb-3" />
            <p className="text-sm text-[#475569]">暂无成员</p>
            <Link
              href="/org/users/invite"
              className="text-sm text-indigo-400 hover:text-indigo-300 mt-2 inline-block"
            >
              邀请成员加入
            </Link>
          </div>
        )}
      </div>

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
