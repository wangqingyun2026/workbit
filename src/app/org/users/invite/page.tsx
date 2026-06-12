'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Mail,
  User,
  Phone,
  Building2,
  Briefcase,
  Shield,
  Key,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Eye,
  EyeOff,
  Copy,
  Loader2,
} from 'lucide-react'

export default function InviteUserPage() {
  const router = useRouter()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [phone, setPhone] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [position, setPosition] = useState('')
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [createdUser, setCreatedUser] = useState<any>(null)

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

  function toggleRole(roleId: string) {
    setSelectedRoles((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !password) {
      setError('请填写姓名、邮箱和密码')
      return
    }
    if (password.length < 6) {
      setError('密码至少6位')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone || undefined,
          departmentId: departmentId || undefined,
          position: position || undefined,
          roleIds: selectedRoles.length > 0 ? selectedRoles : undefined,
        }),
      })
      const json = await res.json()
      if (res.ok) {
        setCreatedUser(json.data)
        setSuccess(true)
      } else {
        setError(json.error || '创建失败')
      }
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  if (success && createdUser) {
    return (
      <div className="p-6 max-w-lg mx-auto space-y-6">
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-8 text-center">
          <CheckCircle2 size={48} className="mx-auto text-green-400 mb-4" />
          <h2 className="text-xl font-bold text-[#f1f5f9] mb-2">用户创建成功</h2>
          <p className="text-sm text-[#94a3b8] mb-6">
            请将以下信息发送给用户
          </p>

          <div className="rounded-lg bg-[#252833] p-4 mb-6 text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-xs text-[#64748b]">邮箱</span>
              <span className="text-sm text-[#e2e8f0] font-mono">{createdUser.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-[#64748b]">密码</span>
              <span className="text-sm text-[#e2e8f0] font-mono">{password}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-center">
            <button
              onClick={() => router.push(`/org/users/${createdUser.id}`)}
              className="px-4 py-2 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all"
            >
              查看用户详情
            </button>
            <button
              onClick={() => {
                setSuccess(false)
                setCreatedUser(null)
                setName('')
                setEmail('')
                setPassword('')
                setPhone('')
                setDepartmentId('')
                setPosition('')
                setSelectedRoles([])
              }}
              className="px-4 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
            >
              继续邀请
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/org" className="text-[#64748b] hover:text-[#94a3b8] transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">邀请用户</h1>
          <p className="text-sm text-[#64748b] mt-0.5">创建新用户账号并分配角色权限</p>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        {error && (
          <div className="flex items-center gap-2 p-3 mb-6 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
                姓名 <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="如：张三"
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
                邮箱 <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@company.com"
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
              密码 <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Key size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="至少6位"
                  className="w-full pl-9 pr-10 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94a3b8]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="button"
                onClick={generatePassword}
                className="px-3 py-2 text-xs text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors whitespace-nowrap"
              >
                生成密码
              </button>
              {password && (
                <button
                  type="button"
                  onClick={copyPassword}
                  className="px-2 py-2 text-xs text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
                  title="复制密码"
                >
                  <Copy size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Phone & Position */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">电话</label>
              <div className="relative">
                <Phone size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="手机号"
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#e2e8f0] mb-2">职位</label>
              <div className="relative">
                <Briefcase size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
                <input
                  type="text"
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  placeholder="如：前端开发"
                  className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Department */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">部门</label>
            <div className="relative">
              <Building2 size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 transition-colors appearance-none"
              >
                <option value="">未分配</option>
                {departments.map((d: any) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none" />
            </div>
          </div>

          {/* Roles */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">角色</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {roles.map((role: any) => (
                <label
                  key={role.id}
                  className={`flex items-center gap-2 p-2.5 rounded-lg cursor-pointer transition-colors ${
                    selectedRoles.includes(role.id)
                      ? 'bg-indigo-500/10 border border-indigo-500/30'
                      : 'bg-[#252833] border border-transparent hover:border-[#333847]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedRoles.includes(role.id)}
                    onChange={() => toggleRole(role.id)}
                    className="rounded bg-[#0f1117] border-[#333847] text-indigo-500 focus:ring-indigo-500"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-[#e2e8f0] truncate">{role.name}</p>
                    <p className="text-xs text-[#475569] truncate font-mono">{role.code}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  创建中...
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  创建用户
                </>
              )}
            </button>
            <Link
              href="/org"
              className="px-5 py-2.5 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
            >
              取消
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
