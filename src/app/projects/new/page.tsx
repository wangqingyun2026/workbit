'use client'

import { Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { AlertCircle, Check, Shield } from 'lucide-react'

interface UserOption { id: string; name: string; email: string }
interface ProductLineOption { id: string; name: string }
interface CopySourceData {
  id?: string; name?: string; description?: string
  productLineId?: string; startDate?: string; endDate?: string
  ownerId?: string; memberIds?: string[]; rejectionReason?: string
}

export default function NewProjectPage() {
  return (
    <Suspense fallback={<div className="p-6 max-w-2xl mx-auto text-sm text-muted-foreground">加载中…</div>}>
      <NewProjectForm />
    </Suspense>
  )
}

function NewProjectForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const copyFrom = searchParams.get('copyFrom')

  const [form, setForm] = useState({
    name: '', description: '', productLineId: '',
    startDate: '', endDate: '', ownerId: '', memberIds: [] as string[],
  })
  const [productLines, setProductLines] = useState<ProductLineOption[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [copySource, setCopySource] = useState<CopySourceData | null>(null)
  const [userRoles, setUserRoles] = useState<string[]>([])

  useEffect(() => {
    fetch('/api/v1/settings/product-lines').then(r => r.json()).then(j => setProductLines(j.data || [])).catch(() => {})
    fetch('/api/v1/users?status=active').then(r => r.json()).then(j => setUsers(j.data?.list || [])).catch(() => {})
    fetch('/api/v1/auth/me').then(r => r.json()).then(j => setUserRoles(j.data?.roles?.map((r: { code: string }) => r.code) || [])).catch(() => {})
  }, [])

  // copyFrom 预填
  useEffect(() => {
    if (!copyFrom) return
    fetch(`/api/v1/projects/${copyFrom}/copy`).then(r => r.json()).then(j => {
      if (j.code === 0 && j.data) {
        const d = j.data
        setCopySource(d)
        setForm(prev => ({
          ...prev,
          name: d.name || '',
          description: d.description || '',
          productLineId: d.productLineId || '',
          startDate: d.startDate ? d.startDate.split('T')[0] : '',
          endDate: d.endDate ? d.endDate.split('T')[0] : '',
          ownerId: d.ownerId || '',
          memberIds: d.memberIds || [],
        }))
      }
    }).catch(() => {})
  }, [copyFrom])

  function updateField(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  function toggleMember(userId: string) {
    setForm(prev => ({
      ...prev,
      memberIds: prev.memberIds.includes(userId)
        ? prev.memberIds.filter(id => id !== userId)
        : [...prev.memberIds, userId],
    }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    setSubmitting(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description || undefined,
        productLineId: form.productLineId || undefined,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
        ownerId: form.ownerId || undefined,
        memberIds: form.memberIds,
      }
      const res = await fetch('/api/v1/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (json.code === 0 && json.data?.id) {
        toast('success', '项目创建成功')
        router.push(`/projects/${json.data.id}`)
      } else {
        toast('error', json.message || '创建失败')
      }
    } catch {
      toast('error', '网络错误，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  const selectClass = cn(
    'h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30'
  )

  const textareaClass = cn(
    'w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 md:text-sm dark:bg-input/30 resize-y min-h-[80px]'
  )

  const isCompanyHead = userRoles.includes('company_head')

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{copyFrom ? '复制并重新提交' : '新建项目'}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">填写项目信息，提交后将进入三级审批流程</p>
      </div>

      {/* 驳回原因横幅（copyFrom 模式） */}
      {copySource?.rejectionReason && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-destructive/10 border border-destructive/30">
          <AlertCircle size={16} className="text-destructive mt-0.5 flex-shrink-0" />
          <div>
            <div className="text-sm font-medium text-destructive">上次驳回原因</div>
            <p className="text-xs text-muted-foreground mt-0.5">{copySource.rejectionReason}</p>
          </div>
        </div>
      )}

      {/* 审批链预览卡 */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-5">
        <h3 className="text-sm font-semibold text-[#f1f5f9] flex items-center gap-2 mb-3">
          <Shield size={16} className="text-indigo-400" />立项审批链
        </h3>
        {isCompanyHead ? (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <Check size={16} className="text-green-400" />
            <span className="text-sm text-green-400">公司最高负责人创建项目，免审直接立项</span>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-0">
              {[
                { level: 1, label: 'L1 部门', desc: '直属部门负责人' },
                { level: 2, label: 'L2 上级', desc: '上级部门负责人' },
                { level: 3, label: 'L3 公司', desc: '公司最高负责人' },
              ].map((step, i) => (
                <div key={step.level} className="flex items-center gap-0">
                  <div className="flex flex-col items-center">
                    <div className="size-8 rounded-full bg-[#252833] border border-[#333847] flex items-center justify-center text-xs font-bold text-[#64748b]">
                      {step.level}
                    </div>
                    <div className="text-[10px] text-[#475569] mt-0.5">{step.label}</div>
                    <div className="text-[11px] text-[#94a3b8]">{step.desc}</div>
                  </div>
                  {i < 2 && <div className="w-10 h-px bg-[#252833] mx-1" />}
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#64748b] mt-3 flex items-center gap-1.5">
              <AlertCircle size={12} />三级审批全部通过后项目自动转为「进行中」
            </p>
          </>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>项目信息</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={submit} className="space-y-5">
            {/* 项目名称 */}
            <div className="space-y-1.5">
              <Label htmlFor="name">项目名称 *</Label>
              <Input
                id="name"
                value={form.name}
                onChange={e => updateField('name', e.target.value)}
                placeholder="输入项目名称"
                required
              />
            </div>

            {/* 描述 */}
            <div className="space-y-1.5">
              <Label htmlFor="description">描述</Label>
              <textarea
                id="description"
                className={textareaClass}
                value={form.description}
                onChange={e => updateField('description', e.target.value)}
                placeholder="项目描述（选填）"
              />
            </div>

            {/* 产品线 */}
            <div className="space-y-1.5">
              <Label htmlFor="productLineId">产品线</Label>
              <select
                id="productLineId"
                className={selectClass}
                value={form.productLineId}
                onChange={e => updateField('productLineId', e.target.value)}
              >
                <option value="">请选择产品线</option>
                {productLines.map(pl => (
                  <option key={pl.id} value={pl.id}>{pl.name}</option>
                ))}
              </select>
            </div>

            {/* 日期区间 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="startDate">开始日期</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={e => updateField('startDate', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="endDate">结束日期</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={e => updateField('endDate', e.target.value)}
                />
              </div>
            </div>

            {/* 负责人 */}
            <div className="space-y-1.5">
              <Label htmlFor="ownerId">项目负责人</Label>
              <select
                id="ownerId"
                className={selectClass}
                value={form.ownerId}
                onChange={e => updateField('ownerId', e.target.value)}
              >
                <option value="">默认当前用户</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.name}{u.email ? ` (${u.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* 项目成员 */}
            <div className="space-y-1.5">
              <Label>项目成员</Label>
              <div className="border border-input rounded-lg p-3 max-h-48 overflow-y-auto space-y-2 dark:bg-input/30">
                {users.length === 0 && (
                  <p className="text-sm text-muted-foreground">暂无可用用户</p>
                )}
                {users.map(u => (
                  <label key={u.id} className="flex items-center gap-2 cursor-pointer hover:bg-accent/50 rounded px-2 py-1">
                    <input
                      type="checkbox"
                      checked={form.memberIds.includes(u.id)}
                      onChange={() => toggleMember(u.id)}
                      className="rounded border-input accent-primary"
                    />
                    <span className="text-sm">
                      {u.name}{u.email ? ` (${u.email})` : ''}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* 提交按钮 */}
            <Button type="submit" disabled={submitting || !form.name.trim()} className="w-full">
              {submitting ? '创建中…' : '创建项目'}
            </Button>
          </form>

          {/* 审批流程提示 */}
          {!isCompanyHead && (
            <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
              项目需经直属部门负责人 → 上级部门负责人 → 公司最高负责人三级审批，全部通过后立项
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
