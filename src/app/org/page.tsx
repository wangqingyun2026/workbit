'use client'
import { useState } from 'react'
import Link from 'next/link'
import DeptTree from '@/components/org/DeptTree'
import UserTable from '@/components/org/UserTable'
import { useToast } from '@/hooks/use-toast'
import { Network, Users, ShieldCheck, GitFork, UserPlus, X, Plus, Loader2 } from 'lucide-react'

type Tab = 'dept' | 'user' | 'role'

export default function OrgPage() {
  const { toast } = useToast()
  const [tab, setTab] = useState<Tab>('dept')

  /* -- 新建部门弹窗 -- */
  const [newDeptOpen, setNewDeptOpen] = useState(false)
  const [deptName, setDeptName] = useState('')
  const [deptParentId, setDeptParentId] = useState('')
  const [deptSaving, setDeptSaving] = useState(false)
  const [departments, setDepartments] = useState<any[]>([])

  async function loadDepartments() {
    const res = await fetch('/api/v1/departments')
    const json = await res.json()
    setDepartments(json.data || [])
  }

  function openNewDept() {
    setNewDeptOpen(true)
    loadDepartments()
  }

  async function handleCreateDept() {
    if (!deptName.trim()) return
    setDeptSaving(true)
    const res = await fetch('/api/v1/departments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: deptName.trim(), parentId: deptParentId || null }),
    })
    if (res.ok) {
      toast('success', '部门已创建')
      setNewDeptOpen(false)
      setDeptName('')
      setDeptParentId('')
    } else {
      const json = await res.json()
      toast('error', json.error || '创建失败')
    }
    setDeptSaving(false)
  }

  /* -- 邀请用户弹窗 -- */
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePwd, setInvitePwd] = useState('')
  const [inviteDeptId, setInviteDeptId] = useState('')
  const [inviteSaving, setInviteSaving] = useState(false)
  const [inviteDepts, setInviteDepts] = useState<any[]>([])

  function openInvite() {
    setInviteOpen(true)
    fetch('/api/v1/departments').then(r => r.json()).then(j => setInviteDepts(j.data || []))
  }

  async function handleInvite() {
    if (!inviteName.trim() || !inviteEmail.trim() || !inviteDeptId) return
    setInviteSaving(true)
    const res = await fetch('/api/v1/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        password: invitePwd || '123456',
        departmentId: inviteDeptId,
      }),
    })
    if (res.ok) {
      toast('success', '用户已邀请')
      setInviteOpen(false)
      setInviteName(''); setInviteEmail(''); setInvitePwd(''); setInviteDeptId('')
    } else {
      const json = await res.json()
      toast('error', json.error || '邀请失败')
    }
    setInviteSaving(false)
  }

  /* ── 渲染 ── */
  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'dept', label: '部门架构', icon: <Network size={14} /> },
    { key: 'user', label: '用户管理', icon: <Users size={14} /> },
    { key: 'role', label: '角色权限', icon: <ShieldCheck size={14} /> },
  ]

  return (
    <div className="p-6 space-y-5">
      {/* 页头 */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">组织架构</h1>
          <p className="text-sm text-[#64748b] mt-0.5">部门层级、用户与角色权限，上级可见下级数据</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={openNewDept}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
            <GitFork size={16} />新建部门
          </button>
          <button onClick={openInvite}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
            <UserPlus size={16} />邀请用户
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#252833]">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
            }`}>
            {t.icon}{t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'dept' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
              <div className="px-5 py-3 border-b border-[#252833]">
                <h2 className="font-semibold text-sm text-[#f1f5f9]">部门树</h2>
              </div>
              <div className="p-3"><DeptTree /></div>
            </div>
          </div>
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
              <div className="px-5 py-3 border-b border-[#252833]">
                <h2 className="font-semibold text-sm text-[#f1f5f9]">部门详情</h2>
                <p className="text-xs text-[#64748b] mt-0.5">点击左侧部门树查看详情</p>
              </div>
              <div className="p-5">
                <p className="text-sm text-[#475569]">请在左侧部门树中选择一个部门查看详情</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'user' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="px-5 py-3 border-b border-[#252833]">
            <h2 className="font-semibold text-sm text-[#f1f5f9]">用户管理</h2>
          </div>
          <div className="p-3"><UserTable /></div>
        </div>
      )}

      {tab === 'role' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-8 text-center">
          <ShieldCheck size={32} className="mx-auto text-[#333847] mb-3" />
          <h2 className="text-lg font-semibold text-[#f1f5f9] mb-2">角色权限管理</h2>
          <p className="text-sm text-[#64748b] mb-4">22 码权限矩阵，角色全量配置</p>
          <Link href="/org/roles"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all">
            进入角色管理
          </Link>
        </div>
      )}

      {/* ── 新建部门弹窗 ── */}
      {newDeptOpen && (
        <>
          <div className="fixed inset-0 z-[1200] bg-black/60" onClick={() => setNewDeptOpen(false)} />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
            <div className="bg-[#1a1d26] border border-[#252833] rounded-xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
                  <GitFork size={16} className="text-indigo-400" />新建部门
                </h3>
                <button onClick={() => setNewDeptOpen(false)} className="text-[#64748b] hover:text-[#f1f5f9]">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">部门名称</label>
                  <input type="text" value={deptName} onChange={e => setDeptName(e.target.value)}
                    placeholder="输入部门名称"
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">上级部门（选填）</label>
                  <select value={deptParentId} onChange={e => setDeptParentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500">
                    <option value="">顶级部门</option>
                    {departments.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.name} {d.path ? `(${d.path})` : ''}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <button onClick={() => setNewDeptOpen(false)}
                  className="px-4 py-2 text-sm text-[#94a3b8] hover:text-[#e2e8f0]">取消</button>
                <button onClick={handleCreateDept} disabled={deptSaving || !deptName.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50">
                  {deptSaving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}创建
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── 邀请用户弹窗 ── */}
      {inviteOpen && (
        <>
          <div className="fixed inset-0 z-[1200] bg-black/60" onClick={() => setInviteOpen(false)} />
          <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4">
            <div className="bg-[#1a1d26] border border-[#252833] rounded-xl shadow-2xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-[#f1f5f9] flex items-center gap-2">
                  <UserPlus size={16} className="text-indigo-400" />邀请用户
                </h3>
                <button onClick={() => setInviteOpen(false)} className="text-[#64748b] hover:text-[#f1f5f9]">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">姓名</label>
                  <input type="text" value={inviteName} onChange={e => setInviteName(e.target.value)}
                    placeholder="用户姓名"
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">邮箱</label>
                  <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">初始密码</label>
                  <input type="text" value={invitePwd} onChange={e => setInvitePwd(e.target.value)}
                    placeholder="默认 123456"
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-xs text-[#64748b] mb-1.5">所属部门</label>
                  <select value={inviteDeptId} onChange={e => setInviteDeptId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500">
                    <option value="">选择部门</option>
                    {inviteDepts.map((d: any) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-5">
                <button onClick={() => setInviteOpen(false)}
                  className="px-4 py-2 text-sm text-[#94a3b8] hover:text-[#e2e8f0]">取消</button>
                <button onClick={handleInvite} disabled={inviteSaving || !inviteName.trim() || !inviteEmail.trim() || !inviteDeptId}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50">
                  {inviteSaving ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}邀请
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
