'use client'
import { signIn } from 'next-auth/react'
import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('admin@company.com')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [pwdError, setPwdError] = useState('')
  const emailRef = useRef<HTMLInputElement>(null)

  function validateEmail(v: string) {
    if (!v.trim()) return '请输入邮箱'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return '请输入合法邮箱'
    return ''
  }

  function handleEmailBlur() {
    setEmailError(validateEmail(email))
  }

  function handlePwdBlur() {
    setPwdError(password ? '' : '请输入密码')
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const eErr = validateEmail(email)
    const pErr = password ? '' : '请输入密码'
    setEmailError(eErr)
    setPwdError(pErr)
    if (eErr || pErr) return

    setLoading(true)
    setError('')
    const result = await signIn('credentials', { email, password, redirect: false })
    if (result?.error) {
      setError('邮箱或密码错误，或账号已被停用')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* ── 左侧：品牌价值主张 ── */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-10 xl:p-14 bg-[#0a0b0f]">
        <div className="space-y-10">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/20">
              W
            </div>
            <div>
              <div className="text-lg font-semibold text-foreground">Workbit</div>
              <div className="text-xs text-muted-foreground">团队任务，井然有序</div>
            </div>
          </div>

          {/* Value Prop */}
          <div>
            <h1 className="text-[28px] font-bold tracking-[-0.02em] leading-tight text-foreground">
              Workbit<br />让每一份工作单元，清晰可控
            </h1>
            <p className="text-sm text-muted-foreground mt-3.5 max-w-[44ch] leading-relaxed">
              Workbit 专注轻量化项目任务协同，适合研发、设计、运营全团队使用，以最小工作单元 Bit 统筹进度，消除信息差。
            </p>
            <p className="text-sm text-muted-foreground mt-1.5 max-w-[44ch] leading-relaxed">
              无需复杂流程，新建项目、拆分任务、分配成员、追踪进度，一站式搞定团队协作全流程。
            </p>

            {/* Feature Cards */}
            <div className="mt-8 space-y-3">
              <div className="flex gap-3 p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                <div className="size-9 rounded-lg bg-indigo-500/10 flex items-center justify-center flex-shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-indigo-400"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
                <div>
                  <b className="text-sm text-foreground">三级审批责任链</b>
                  <p className="text-xs text-muted-foreground mt-0.5">立项经部门、上级、公司逐级审批，每步留痕可追溯</p>
                </div>
              </div>
              <div className="flex gap-3 p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                <div className="size-9 rounded-lg bg-purple-500/10 flex items-center justify-center flex-shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-400"><line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                </div>
                <div>
                  <b className="text-sm text-foreground">九态任务状态机</b>
                  <p className="text-xs text-muted-foreground mt-0.5">含待审核、暂停、验收门禁，状态流转受规则约束</p>
                </div>
              </div>
              <div className="flex gap-3 p-3.5 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                <div className="size-9 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-400"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div>
                  <b className="text-sm text-foreground">组织数据权限</b>
                  <p className="text-xs text-muted-foreground mt-0.5">上级可见下级数据，跨部门指派受 org-scope 约束</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-muted-foreground/60">企业内部项目管理平台 · 演示原型</div>
      </div>

      {/* ── 右侧：登录表单 ── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[360px]">
          <h2 className="text-xl font-semibold tracking-[-0.01em] text-foreground">登录</h2>
          <p className="text-xs text-muted-foreground mt-1 mb-6">输入账号密码进入工作台</p>

          {/* 401 错误 */}
          {error && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs mb-4">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
            {/* 邮箱 */}
            <div className="space-y-1">
              <label className="text-sm text-foreground">
                邮箱 <span className="text-destructive">*</span>
              </label>
              <Input
                ref={emailRef}
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError('') }}
                onBlur={handleEmailBlur}
                placeholder="admin@company.com"
                className={emailError ? 'border-destructive' : ''}
              />
              {emailError && <div className="text-xs text-destructive">{emailError}</div>}
            </div>

            {/* 密码 */}
            <div className="space-y-1">
              <label className="text-sm text-foreground">
                密码 <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (pwdError) setPwdError('') }}
                  onBlur={handlePwdBlur}
                  placeholder="至少 1 位"
                  className={`pr-9 ${pwdError ? 'border-destructive' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPwd ? '隐藏密码' : '显示密码'}
                >
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {pwdError && <div className="text-xs text-destructive">{pwdError}</div>}
            </div>

            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? '登录中...' : '登录'}
            </Button>
            <p className="text-[11.5px] text-muted-foreground text-center">演示账号已预填，直接登录</p>
          </form>
        </div>
      </div>
    </div>
  )
}
