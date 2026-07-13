'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface UserOption {
  id: string
  name: string
  email: string
}

interface ProductLineOption {
  id: string
  name: string
}

export default function NewProjectPage() {
  const [form, setForm] = useState({
    name: '',
    description: '',
    productLineId: '',
    startDate: '',
    endDate: '',
    ownerId: '',
    memberIds: [] as string[],
  })
  const [productLines, setProductLines] = useState<ProductLineOption[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [submitting, setSubmitting] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    fetch('/api/v1/settings/product-lines')
      .then(r => r.json())
      .then(j => setProductLines(j.data || []))
      .catch(() => setProductLines([]))

    fetch('/api/v1/users?status=active')
      .then(r => r.json())
      .then(j => {
        const list: UserOption[] = j.data?.list || j.data || []
        setUsers(list)
      })
      .catch(() => setUsers([]))
  }, [])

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

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-foreground mb-6">新建项目</h1>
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
          <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
            项目需经直属部门负责人 → 上级部门负责人 → 公司最高负责人三级审批，全部通过后立项
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
