'use client'

import { useState, useEffect } from 'react'

const NOTIFICATION_TYPES = [
  { value: 'assign', label: '任务分配' },
  { value: 'review_request', label: '审核请求' },
  { value: 'review_result', label: '审核结果' },
  { value: 'collaborator_added', label: '添加协作人' },
  { value: 'deadline_reminder', label: '到期提醒' },
  { value: 'task_cancelled', label: '任务取消' },
]

const CHANNELS = [
  { value: 'both', label: '站内+飞书' },
  { value: 'in_app', label: '仅站内' },
  { value: 'feishu', label: '仅飞书' },
  { value: 'none', label: '不通知' },
]

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null)
  const [prefs, setPrefs] = useState<any[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((json) => setProfile(json.data))
    fetch('/api/v1/profile/notification-prefs')
      .then((r) => r.json())
      .then((json) => setPrefs(json.data || []))
  }, [])

  function updatePref(type: string, channel: string) {
    setPrefs((prev) => {
      const idx = prev.findIndex((p: any) => p.notificationType === type)
      if (idx >= 0) {
        const n = [...prev]
        n[idx] = { ...n[idx], channel }
        return n
      }
      return [...prev, { notificationType: type, channel }]
    })
  }

  async function savePrefs() {
    setSaving(true)
    await fetch('/api/v1/profile/notification-prefs', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefs }),
    })
    setSaving(false)
  }

  if (!profile) return <div className="p-6">Loading...</div>

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">个人设置</h1>

      <div className="bg-card rounded-lg border border-border p-5">
        <h2 className="font-semibold mb-3">基本信息</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">姓名</dt>
            <dd>{profile.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">邮箱</dt>
            <dd>{profile.email}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">部门</dt>
            <dd>{profile.department?.name || '-'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">角色</dt>
            <dd>{profile.roles?.map((r: any) => r.name).join(', ')}</dd>
          </div>
        </dl>
      </div>

      <div className="bg-card rounded-lg border border-border p-5">
        <h2 className="font-semibold mb-3">通知偏好</h2>
        <div className="space-y-3">
          {NOTIFICATION_TYPES.map((nt) => {
            const pref = prefs.find((p: any) => p.notificationType === nt.value)
            return (
              <div key={nt.value} className="flex items-center justify-between text-sm">
                <span>{nt.label}</span>
                <select
                  value={pref?.channel || 'both'}
                  onChange={(e) => updatePref(nt.value, e.target.value)}
                  className="px-2 py-1 border border-input rounded text-sm"
                >
                  {CHANNELS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
        <button
          onClick={savePrefs}
          disabled={saving}
          className="mt-4 px-4 py-2 bg-primary text-white text-sm rounded-md hover:bg-primary/80 disabled:opacity-50"
        >
          {saving ? '保存中...' : '保存偏好'}
        </button>
      </div>
    </div>
  )
}
