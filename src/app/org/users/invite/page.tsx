'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Key,
  UserPlus, CheckCircle2, AlertCircle,
  Eye, EyeOff, Copy, Loader2, Info,
} from 'lucide-react'

export default function InviteUserPage() {
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [position, setPosition] = useState('')
  const [roleId, setRoleId] = useState('')
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([])
  const [roles, setRoles] = useState<{ id: string; name: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [createdUser, setCreatedUser] = useState<{ id: string; name: string; email: string; password: string; department?: { name: string } } | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/v1/departments').then((r) => r.json()),
      fetch('/api/v1/roles').then((r) => r.json()),
    ]).then(([deptsJson, rolesJson]) => {
      setDepartments(deptsJson.data || [])
      setRoles(rolesJson.data || [])
    })
  }, [])

  function generatePassword() {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$'
    let pw = ''
    for (let i = 0; i < 16; i++) {
      pw += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setPassword(pw)
    setShowPassword(true)
  }

  function copyPassword() {
    navigator.clipboard.writeText(password)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('请填写有效的邮箱地址'); return }
    if (!name.trim()) { setError('请填写姓名'); return }
    if (!password) { setError('请填写密码'); return }
    if (password.length < 6) { setError('密码至少6位'); return }

    setLoading(true)
    setError('')

    try {
      const body: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone || undefined,
        departmentId: departmentId || undefined,
        position: position || undefined,
      }
      if (roleId) body.roleIds = [roleId]

      const res = await fetch('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (res.ok) {
        setCreatedUser(json.data)
        setSuccess(true)
      } else {
        setError(json.message || '创建失败')
      }
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  if (success && createdUser) {
    return (
      <div style={{ padding: 24, maxWidth: 480, margin: '0 auto' }}>
        <div className="proto-card" style={{ padding: 32, textAlign: 'center' }}>
          <CheckCircle2 size={48} style={{ color: '#22c55e', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>用户创建成功</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>
            请将以下信息发送给用户
          </p>

          <div style={{ background: 'var(--bg-raised)', borderRadius: 8, padding: 16, marginBottom: 24, textAlign: 'left' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>邮箱</span>
              <span style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{createdUser.email}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>密码</span>
              <span style={{ fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{password}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'center' }}>
            <button
              onClick={() => router.push(`/org/users/${createdUser.id}`)}
              className="proto-btn primary"
            >
              查看用户详情
            </button>
            <button
              onClick={() => {
                setSuccess(false)
                setCreatedUser(null)
                setEmail(''); setName(''); setPassword('')
                setPhone(''); setDepartmentId(''); setPosition(''); setRoleId('')
              }}
              className="proto-btn secondary"
            >
              继续邀请
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Link href="/org" style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>邀请用户</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>创建新用户账号并分配角色权限</div>
        </div>
      </div>

      {/* Form Card */}
      <div className="proto-card" style={{ padding: 24 }}>
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', marginBottom: 20, borderRadius: 8, background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#fca5a5', fontSize: 13 }}>
            <AlertCircle size={16} />{error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email & Name (email first per prototype) */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="proto-field">
              <label>邮箱 <span className="req">*</span></label>
              <input className="proto-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@company.com" />
            </div>
            <div className="proto-field">
              <label>姓名 <span className="req">*</span></label>
              <input className="proto-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="如：张三" />
            </div>
          </div>

          {/* Password */}
          <div className="proto-field">
            <label>密码 <span className="req">*</span></label>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Key size={16} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="proto-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少6位"
                  style={{ paddingLeft: 34, fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', color: '#475569', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button type="button" className="proto-btn secondary sm" onClick={generatePassword}>
                生成密码
              </button>
              {password && (
                <button type="button" className="proto-btn secondary sm" onClick={copyPassword} title="复制密码" style={{ padding: '0 8px' }}>
                  <Copy size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Phone & Position */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="proto-field">
              <label>电话</label>
              <input className="proto-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="手机号" />
            </div>
            <div className="proto-field">
              <label>职位</label>
              <input className="proto-input" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="如：前端开发" />
            </div>
          </div>

          {/* Department & Role */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="proto-field">
              <label>部门</label>
              <select className="proto-select" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">未分配</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="proto-field">
              <label>系统角色</label>
              <select className="proto-select" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
                <option value="">默认角色</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="proto-t-xs proto-t-ter" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Info size={13} />邀请将发送登录链接至邮箱，用户首次登录设置密码
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="submit"
              className="proto-btn primary"
              disabled={loading}
              style={loading ? { opacity: .5, cursor: 'not-allowed' } : {}}
            >
              {loading ? <><Loader2 size={14} className="animate-spin" />创建中...</> : <><UserPlus size={14} />创建用户</>}
            </button>
            <Link href="/org" className="proto-btn secondary">取消</Link>
          </div>
        </form>
      </div>
    </div>
  )
}
