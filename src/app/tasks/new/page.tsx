'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'

interface ProjectOption {
  id: string
  name: string
}

interface UserOption {
  id: string
  name: string
  email: string
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: '低' },
  { value: 'medium', label: '中' },
  { value: 'high', label: '高' },
  { value: 'urgent', label: '紧急' },
] as const

export default function NewTaskPage() {
  const router = useRouter()
  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    priority: '',
    assigneeId: '',
    dueDate: '',
    estimatedHours: '',
    parentTaskId: '',
  })
  const [projects, setProjects] = useState<ProjectOption[]>([])
  const [users, setUsers] = useState<UserOption[]>([])
  const [submitting, setSubmitting] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetch('/api/v1/projects?status=active')
      .then(r => r.json())
      .then(j => {
        const list: ProjectOption[] = j.data?.list || j.data || []
        setProjects(list)
      })
      .catch(() => setProjects([]))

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

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.projectId || !form.title.trim()) return
    setSubmitting(true)
    try {
      const body = {
        projectId: form.projectId,
        title: form.title.trim(),
        description: form.description || undefined,
        priority: form.priority || undefined,
        assigneeId: form.assigneeId || undefined,
        dueDate: form.dueDate || undefined,
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null,
        parentTaskId: form.parentTaskId || null,
      }
      const res = await fetch('/api/v1/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (json.code === 0 && json.data?.id) {
        router.push(`/tasks/${json.data.id}`)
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
      <h1 className="text-2xl font-bold text-foreground mb-6">新建任务</h1>
      <Card>
        <CardHeader>
          <CardTitle>任务信息</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={submit} className="space-y-5">
            {/* 所属项目 */}
            <div className="space-y-1.5">
              <Label htmlFor="projectId">所属项目 *</Label>
              <select
                id="projectId"
                className={selectClass}
                value={form.projectId}
                onChange={e => updateField('projectId', e.target.value)}
                required
              >
                <option value="">请选择项目</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* 任务标题 */}
            <div className="space-y-1.5">
              <Label htmlFor="title">任务标题 *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={e => updateField('title', e.target.value)}
                placeholder="输入任务标题"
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
                placeholder="任务描述（选填）"
              />
            </div>

            {/* 优先级 + 负责人 并排 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="priority">优先级</Label>
                <select
                  id="priority"
                  className={selectClass}
                  value={form.priority}
                  onChange={e => updateField('priority', e.target.value)}
                >
                  <option value="">默认（中）</option>
                  {PRIORITY_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="assigneeId">负责人</Label>
                <select
                  id="assigneeId"
                  className={selectClass}
                  value={form.assigneeId}
                  onChange={e => updateField('assigneeId', e.target.value)}
                >
                  <option value="">暂不指派</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name}{u.email ? ` (${u.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 截止日期 + 预估工时 并排 */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="dueDate">截止日期</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={form.dueDate}
                  onChange={e => updateField('dueDate', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="estimatedHours">预估工时（小时）</Label>
                <Input
                  id="estimatedHours"
                  type="number"
                  min="0"
                  step="0.5"
                  value={form.estimatedHours}
                  onChange={e => updateField('estimatedHours', e.target.value)}
                  placeholder="如：4"
                />
              </div>
            </div>

            {/* 父任务 ID */}
            <div className="space-y-1.5">
              <Label htmlFor="parentTaskId">父任务 ID</Label>
              <Input
                id="parentTaskId"
                value={form.parentTaskId}
                onChange={e => updateField('parentTaskId', e.target.value)}
                placeholder="选填，填写已有任务 ID"
              />
            </div>

            {/* 提交按钮 */}
            <Button
              type="submit"
              disabled={submitting || !form.projectId || !form.title.trim()}
              className="w-full"
            >
              {submitting ? '创建中…' : '创建任务'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
