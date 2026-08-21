'use client'
import { useState, useEffect } from 'react'
import { User, Lock, Bell, Save, Loader2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

type Tab = 'info' | 'password' | 'notifications'

const NOTIFICATION_TYPES = [
  { value: 'assign', label: '任务分配' }, { value: 'review_request', label: '审核请求' },
  { value: 'review_result', label: '审核结果' }, { value: 'collaborator_added', label: '添加协作人' },
  { value: 'deadline_reminder', label: '到期提醒' }, { value: 'task_cancelled', label: '任务取消' },
]
const CHANNELS = [
  { value: 'both', label: '站内+飞书' }, { value: 'in_app', label: '仅站内' },
  { value: 'feishu', label: '仅飞书' }, { value: 'none', label: '不通知' },
]

export default function ProfilePage() {
  const { toast } = useToast()
  const [tab, setTab] = useState<Tab>('info')
  const [profile, setProfile] = useState<{ name?: string; email?: string; phone?: string; position?: string; status?: string; department?: { name: string }; roles?: { name: string }[] } | null>(null)
  const [prefs, setPrefs] = useState<{ notificationType: string; channel: string }[]>([])
  const [saving, setSaving] = useState(false)

  // Password change
  const [oldPwd, setOldPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [pwdSaving, setPwdSaving] = useState(false)

  useEffect(() => {
    fetch('/api/v1/auth/me').then(r => r.json()).then(j => setProfile(j.data))
    fetch('/api/v1/profile/notification-prefs').then(r => r.json()).then(j => setPrefs(j.data || []))
  }, [])

  function updatePref(type: string, channel: string) {
    setPrefs(prev => {
      const idx = prev.findIndex(p => p.notificationType === type)
      if (idx >= 0) { const n = [...prev]; n[idx] = { ...n[idx], channel }; return n }
      return [...prev, { notificationType: type, channel }]
    })
  }

  async function savePrefs() {
    setSaving(true)
    await fetch('/api/v1/profile/notification-prefs', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prefs }),
    })
    setSaving(false)
    toast('success', '通知偏好已保存')
  }

  async function changePassword() {
    if (!oldPwd || !newPwd) return
    if (newPwd.length < 6) { toast('error', '密码至少 6 位'); return }
    setPwdSaving(true)
    const res = await fetch('/api/v1/auth/password', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ oldPassword: oldPwd, newPassword: newPwd }),
    })
    if (res.ok) { toast('success', '密码已修改'); setOldPwd(''); setNewPwd('') }
    else { const json = await res.json(); toast('error', json.message || '修改失败') }
    setPwdSaving(false)
  }

  if (!profile) return <div className="p-6 flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" /></div>

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'info', label: '基本信息', icon: <User size={16} /> },
    { key: 'password', label: '修改密码', icon: <Lock size={16} /> },
    { key: 'notifications', label: '通知偏好', icon: <Bell size={16} /> },
  ]

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-[#f1f5f9]">个人设置</h1>

      <div className="flex gap-1 border-b border-[#252833]">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-indigo-500 text-indigo-400' : 'border-transparent text-[#64748b] hover:text-[#e2e8f0]'
            }`}>{t.icon}{t.label}</button>
        ))}
      </div>

      {/* Basic Info */}
      {tab === 'info' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <div className="space-y-4">
            {[
              { label: '姓名', value: profile.name },
              { label: '邮箱', value: profile.email },
              { label: '手机', value: profile.phone || '-' },
              { label: '职位', value: profile.position || '-' },
              { label: '部门', value: profile.department?.name || '-' },
              { label: '角色', value: profile.roles?.map((r: { name: string }) => r.name).join(', ') || '-' },
              { label: '状态', value: profile.status === 'active' ? '活跃' : '已停用' },
            ].map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-[#1e2130] last:border-b-0">
                <span className="text-sm text-[#64748b]">{item.label}</span>
                <span className="text-sm text-[#e2e8f0]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Password */}
      {tab === 'password' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6 space-y-4">
          <p className="text-sm text-[#64748b]">修改登录密码，新密码至少 6 位</p>
          <div>
            <label className="block text-xs text-[#64748b] mb-1.5">当前密码</label>
            <input type="password" value={oldPwd} onChange={e => setOldPwd(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="block text-xs text-[#64748b] mb-1.5">新密码</label>
            <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500" />
          </div>
          <button onClick={changePassword} disabled={pwdSaving || !oldPwd || !newPwd}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50">
            {pwdSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}修改密码
          </button>
        </div>
      )}

      {/* Notifications */}
      {tab === 'notifications' && (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
          <p className="text-sm text-[#64748b] mb-4">配置每种通知类型的推送通道</p>
          <div className="space-y-3">
            {NOTIFICATION_TYPES.map(nt => {
              const pref = prefs.find(p => p.notificationType === nt.value)
              return (
                <div key={nt.value} className="flex items-center justify-between py-2 border-b border-[#1e2130] last:border-b-0">
                  <span className="text-sm text-[#e2e8f0]">{nt.label}</span>
                  <select value={pref?.channel || 'both'} onChange={e => updatePref(nt.value, e.target.value)}
                    className="px-2.5 py-1.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0]">
                    {CHANNELS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              )
            })}
          </div>
          <button onClick={savePrefs} disabled={saving}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all disabled:opacity-50">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}保存偏好
          </button>
        </div>
      )}
    </div>
  )
}
