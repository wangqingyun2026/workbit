'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Save,
  Settings,
  Users,
  Shield,
  Archive,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  ChevronDown,
  UserPlus,
  Crown,
} from 'lucide-react'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'

type Tab = 'general' | 'members' | 'reviewers' | 'tags' | 'danger'

export default function ProjectSettingsPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [project, setProject] = useState<{ name?: string; description?: string; productLine?: { id: string; name: string }; startDate?: string; endDate?: string; members?: { userId: string; role: string; user: { id: string; name: string; email: string; avatar?: string; department?: { id: string; name: string } | null } }[]; reviewerConfigs?: { memberId: string; member?: { name: string }; reviewer?: { id: string; name: string }; reviewerId?: string }[] } | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [activeTab, setActiveTab] = useState<Tab>('general')

  // General form
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editProductLineId, setEditProductLineId] = useState('')
  const [editStartDate, setEditStartDate] = useState('')
  const [editEndDate, setEditEndDate] = useState('')
  const [productLines, setProductLines] = useState<{ id: string; name: string }[]>([])

  // Members
  const [allUsers, setAllUsers] = useState<{ id: string; name: string; email: string; department?: { name: string } }[]>([])
  const [addMemberId, setAddMemberId] = useState('')
  const [addMemberRole, setAddMemberRole] = useState('member')

  // Reviewer configs
  const [reviewerMemberId, setReviewerMemberId] = useState('')
  const [reviewerReviewerId, setReviewerReviewerId] = useState('')

  // Transfer (FR-PROJ-014)
  const [transferOwnerId, setTransferOwnerId] = useState('')
  const [confirmTransferOpen, setConfirmTransferOpen] = useState(false)
  const [confirmArchiveOpen, setConfirmArchiveOpen] = useState(false)

  // Tags
  const [projectTags, setProjectTags] = useState<{ id: string; name: string; color?: string | null; _count?: { tasks: number; taskTags: number } }[]>([])
  const [newTagName, setNewTagName] = useState('')
  const [newTagColor, setNewTagColor] = useState('')

  useEffect(() => {
    loadAll()
  }, [projectId])

  async function loadAll() {
    const [projRes, linesRes, usersRes, tagsRes] = await Promise.all([
      fetch(`/api/v1/projects/${projectId}`),
      fetch('/api/v1/settings/product-lines'),
      fetch('/api/v1/users?pageSize=100'),
      fetch(`/api/v1/projects/${projectId}/tags`),
    ])
    const proj = (await projRes.json()).data
    const lines = (await linesRes.json()).data || []
    const users = (await usersRes.json()).data?.list || []

    setProject(proj)
    setProductLines(lines)
    setAllUsers(users)
    setProjectTags(((await tagsRes.json()).data) || [])

    setEditName(proj.name || '')
    setEditDesc(proj.description || '')
    setEditProductLineId(proj.productLine?.id || '')
    setEditStartDate(proj.startDate ? proj.startDate.split('T')[0] : '')
    setEditEndDate(proj.endDate ? proj.endDate.split('T')[0] : '')

    setLoading(false)
  }

  async function handleTransfer() {
    if (!transferOwnerId) return
    setConfirmTransferOpen(false)
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/v1/projects/${projectId}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newOwnerId: transferOwnerId }),
      })
      const json = await res.json()
      if (json.code === 0) {
        setSuccess('项目已转让')
        setTransferOwnerId('')
        loadAll()
      } else {
        setError(json.message || '转让失败')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveGeneral() {
    setSaving(true)
    setError('')
    setSuccess('')
    const res = await fetch(`/api/v1/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: editName,
        description: editDesc,
        productLineId: editProductLineId || null,
        startDate: editStartDate || null,
        endDate: editEndDate || null,
      }),
    })
    if (res.ok) {
      setSuccess('设置已保存')
      setTimeout(() => setSuccess(''), 3000)
      loadAll()
    } else {
      const json = await res.json()
      setError(json.error || '保存失败')
    }
    setSaving(false)
  }

  async function handleAddMember() {
    if (!addMemberId) return
    setError('')
    const res = await fetch(`/api/v1/projects/${projectId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: addMemberId, role: addMemberRole }),
    })
    if (res.ok) {
      setAddMemberId('')
      loadAll()
    } else {
      const json = await res.json()
      setError(json.error || '添加失败')
    }
  }

  async function handleRemoveMember(memberId: string) {
    await fetch(`/api/v1/projects/${projectId}/members`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: memberId }),
    })
    loadAll()
  }

  async function handleAddReviewer() {
    if (!reviewerMemberId || !reviewerReviewerId) return
    setError('')
    const res = await fetch(`/api/v1/projects/${projectId}/reviewers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId: reviewerMemberId, reviewerId: reviewerReviewerId }),
    })
    if (res.ok) {
      setReviewerMemberId('')
      setReviewerReviewerId('')
      loadAll()
    } else {
      const json = await res.json()
      setError(json.error || '添加失败')
    }
  }

  async function handleRemoveReviewer(memberId: string) {
    await fetch(`/api/v1/projects/${projectId}/reviewers`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId }),
    })
    loadAll()
  }

  async function handleCreateTag() {
    const name = newTagName.trim()
    if (!name) return
    setSaving(true)
    const res = await fetch(`/api/v1/projects/${projectId}/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, color: newTagColor || null }),
    })
    const json = await res.json()
    if (json.code === 0) {
      setNewTagName('')
      setNewTagColor('')
      loadAll()
    } else {
      setError(json.message || '创建失败')
    }
    setSaving(false)
  }

  async function handleArchive() {
    setConfirmArchiveOpen(false)
    const res = await fetch(`/api/v1/projects/${projectId}`, { method: 'DELETE' })
    if (res.ok) {
      router.push('/projects')
    } else {
      const json = await res.json()
      setError(json.error || '归档失败')
    }
  }

  async function handleStatusChange(status: string) {
    setSaving(true)
    const res = await fetch(`/api/v1/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    if (res.ok) {
      loadAll()
    }
    setSaving(false)
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'general', label: '基本信息', icon: <Settings size={16} /> },
    { key: 'members', label: '成员管理', icon: <Users size={16} /> },
    { key: 'reviewers', label: '审核配置', icon: <Shield size={16} /> },
    { key: 'tags', label: '标签管理', icon: <span className="text-xs">#</span> },
    { key: 'danger', label: '危险操作', icon: <AlertCircle size={16} /> },
  ]

  const members = project?.members || []
  const reviewerConfigs = project?.reviewerConfigs || []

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
      <div className="flex items-center gap-3">
        <Link href={`/projects/${projectId}`} className="text-[#64748b] hover:text-[#94a3b8] transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">项目设置</h1>
          <p className="text-sm text-[#64748b] mt-0.5">{project?.name}</p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/100/10 border border-red-500/20 text-red-400 text-sm">
          <AlertCircle size={16} />{error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/100/10 border border-green-500/20 text-green-400 text-sm">
          <CheckCircle2 size={16} />{success}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#252833] pb-0">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
              activeTab === tab.key
                ? 'bg-[#1a1d26] text-[#f1f5f9] border border-b-transparent border-[#252833] -mb-px'
                : 'text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#1a1d26]/50'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-t-0 border-[#252833] bg-[#1a1d26] p-6">
        {/* General Tab */}
        {activeTab === 'general' && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">项目名称</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">项目描述</label>
              <textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                rows={4}
                placeholder="项目描述..."
                className="w-full px-3 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">产品线</label>
              <div className="relative">
                <select
                  value={editProductLineId}
                  onChange={(e) => setEditProductLineId(e.target.value)}
                  className="w-full pl-3 pr-8 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                >
                  <option value="">未分配</option>
                  {productLines.map((pl) => (
                    <option key={pl.id} value={pl.id}>{pl.name}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#e2e8f0] mb-2">开始日期</label>
                <input
                  type="date"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#e2e8f0] mb-2">结束日期</label>
                <input
                  type="date"
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <button
              onClick={handleSaveGeneral}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              保存设置
            </button>
          </div>
        )}

        {/* Members Tab */}
        {activeTab === 'members' && (
          <div className="space-y-6">
            <div className="flex items-end gap-3 max-w-lg">
              <div className="flex-1">
                <label className="block text-xs text-[#64748b] mb-1.5">添加成员</label>
                <div className="relative">
                  <select
                    value={addMemberId}
                    onChange={(e) => setAddMemberId(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                  >
                    <option value="">选择用户...</option>
                    {allUsers
                      .filter((u) => !members.some((m: { user?: { id: string } }) => m.user?.id === u.id))
                      .map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                  </select>
                  <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#64748b] mb-1.5">角色</label>
                <select
                  value={addMemberRole}
                  onChange={(e) => setAddMemberRole(e.target.value)}
                  className="pl-3 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                >
                  <option value="member">成员</option>
                  <option value="owner">负责人</option>
                </select>
              </div>
              <button
                onClick={handleAddMember}
                disabled={!addMemberId}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
              >
                <UserPlus size={16} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#252833]">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">成员</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">部门</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">角色</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.userId} className="border-b border-[#1e2130] hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center">
                            <span className="text-xs font-medium text-indigo-400">
                              {m.user?.name?.charAt(0) || '?'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm text-[#e2e8f0]">{m.user?.name}</p>
                            <p className="text-xs text-[#475569]">{m.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94a3b8]">
                        {m.user?.department?.name || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          m.role === 'owner'
                            ? 'bg-yellow-500/10 text-yellow-400'
                            : 'bg-[#252833] text-[#94a3b8]'
                        }`}>
                          {m.role === 'owner' && <Crown size={12} />}
                          {m.role === 'owner' ? '负责人' : '成员'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleRemoveMember(m.userId)}
                          className="text-xs text-red-400 hover:text-red-300 transition-colors"
                        >
                          移除
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Reviewers Tab */}
        {activeTab === 'reviewers' && (
          <div className="space-y-6">
            <p className="text-sm text-[#64748b]">
              配置项目成员的审核人。成员提交任务后，指定的审核人将收到审核请求。
            </p>

            <div className="flex items-end gap-3 max-w-2xl">
              <div className="flex-1">
                <label className="block text-xs text-[#64748b] mb-1.5">成员</label>
                <select
                  value={reviewerMemberId}
                  onChange={(e) => setReviewerMemberId(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                >
                  <option value="">选择成员...</option>
                  {members.map((m: { userId: string; user?: { name: string } }) => (
                    <option key={m.userId} value={m.userId}>{m.user?.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs text-[#64748b] mb-1.5">审核人</label>
                <select
                  value={reviewerReviewerId}
                  onChange={(e) => setReviewerReviewerId(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 appearance-none"
                >
                  <option value="">选择审核人...</option>
                  {allUsers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleAddReviewer}
                disabled={!reviewerMemberId || !reviewerReviewerId}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>

            {reviewerConfigs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#252833]">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">成员</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">审核人</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviewerConfigs.map((rc: { memberId: string; member?: { name: string }; reviewer?: { id: string; name: string }; reviewerId?: string }) => (
                      <tr key={`${rc.memberId}-${rc.reviewerId}`} className="border-b border-[#1e2130]">
                        <td className="px-4 py-3 text-sm text-[#e2e8f0]">{rc.member?.name}</td>
                        <td className="px-4 py-3 text-sm text-[#e2e8f0]">{rc.reviewer?.name}</td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleRemoveReviewer(rc.memberId)}
                            className="text-xs text-red-400 hover:text-red-300"
                          >
                            移除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#475569] py-4">暂无审核配置</p>
            )}
          </div>
        )}

        {/* Tags Tab */}
        {activeTab === 'tags' && (
          <div className="space-y-6">
            <p className="text-sm text-[#64748b]">
              管理项目标签。标签可用于分组任务，添加后可在任务详情中为任务打标签。
            </p>

            <div className="flex items-end gap-3 max-w-lg">
              <div className="flex-1">
                <label className="block text-xs text-[#64748b] mb-1.5">标签名称</label>
                <input
                  type="text"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  placeholder="输入标签名"
                  className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleCreateTag() }}
                />
              </div>
              <div>
                <label className="block text-xs text-[#64748b] mb-1.5">颜色（选填）</label>
                <input
                  type="color"
                  value={newTagColor}
                  onChange={(e) => setNewTagColor(e.target.value)}
                  className="w-10 h-9 rounded-lg border border-[#333847] bg-[#252833] cursor-pointer"
                />
              </div>
              <button
                onClick={handleCreateTag}
                disabled={!newTagName.trim() || saving}
                className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50"
              >
                <Plus size={16} />
              </button>
            </div>

            {projectTags.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#252833]">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">标签</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">使用次数</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectTags.map((tag) => (
                      <tr key={tag.id} className="border-b border-[#1e2130]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {tag.color && (
                              <span className="size-3 rounded-full" style={{ backgroundColor: tag.color }} />
                            )}
                            <span className="text-sm text-[#e2e8f0]">{tag.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#94a3b8]">{tag._count?.taskTags ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#475569] py-4">暂无标签，创建第一个标签吧</p>
            )}
          </div>
        )}

        {/* Danger Tab */}
        {activeTab === 'danger' && (
          <div className="space-y-6 max-w-xl">
            <div className="p-4 rounded-lg border border-red-500/20 bg-destructive/100/5">
              <h3 className="text-sm font-semibold text-red-400 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                危险操作区域
              </h3>
              <p className="text-xs text-[#94a3b8] mb-4">
                以下操作可能影响项目数据，请谨慎操作。部分操作不可撤销。
              </p>

              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-[#252833]">
                  <div>
                    <p className="text-sm text-[#e2e8f0] font-medium">归档项目</p>
                    <p className="text-xs text-[#64748b]">归档后任务可查看但不能修改</p>
                  </div>
                  <button
                    onClick={() => setConfirmArchiveOpen(true)}
                    className="px-3 py-1.5 text-xs font-medium text-red-400 border border-red-500/20 rounded-lg hover:bg-destructive/100/10 transition-colors"
                  >
                    <Archive size={14} className="inline mr-1" />
                    归档
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#252833]">
                  <div>
                    <p className="text-sm text-[#e2e8f0] font-medium">标记为完成</p>
                    <p className="text-xs text-[#64748b]">项目完成后不可新建任务</p>
                  </div>
                  <button
                    onClick={() => handleStatusChange('completed')}
                    className="px-3 py-1.5 text-xs font-medium text-green-400 border border-green-500/20 rounded-lg hover:bg-primary/100/10 transition-colors"
                  >
                    <CheckCircle2 size={14} className="inline mr-1" />
                    完成
                  </button>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-[#252833]">
                  <div>
                    <p className="text-sm text-[#e2e8f0] font-medium">转让项目</p>
                    <p className="text-xs text-[#64748b]">负责人转给项目内其他成员，非终态任务审核人同步转移</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={transferOwnerId}
                      onChange={e => setTransferOwnerId(e.target.value)}
                      className="px-2 py-1.5 text-xs border border-input rounded-lg bg-[#1a1d26] text-[#e2e8f0]"
                    >
                      <option value="">选择新负责人</option>
                      {project?.members?.filter((m: { role: string; userId: string; user?: { name: string } }) => m.role !== 'owner').map((m) => (
                        <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => setConfirmTransferOpen(true)}
                      disabled={!transferOwnerId || saving}
                      className="px-3 py-1.5 text-xs font-medium text-red-400 border border-red-500/20 rounded-lg hover:bg-destructive/100/10 transition-colors disabled:opacity-50"
                    >
                      转让
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmTransferOpen}
        title="转让项目"
        description="确认将项目负责人转让给该成员？非终态任务审核人将同步转移。"
        confirmLabel="确认转让"
        variant="danger"
        onConfirm={handleTransfer}
        onCancel={() => setConfirmTransferOpen(false)}
      />

      <ConfirmDialog
        open={confirmArchiveOpen}
        title="归档项目"
        description="确定归档此项目？归档后任务仍可查看但不能修改。"
        confirmLabel="确认归档"
        variant="danger"
        onConfirm={handleArchive}
        onCancel={() => setConfirmArchiveOpen(false)}
      />
    </div>
  )
}
