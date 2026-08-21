'use client'
import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { StateBadge, PriorityBadge } from '@/components/task/StateBadge'
import { TaskActionBar } from '@/components/task/TaskActionBar'
import { TagSelector } from '@/components/task/TagSelector'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface TaskDetail {
  id: string; title: string; status: string; priority?: string
  description?: string; projectId?: string; project?: { name: string }
  assignee?: { id: string; name: string }; reviewer?: { id: string; name: string }
  creator?: { id: string; name: string }
  creatorId?: string; assigneeId?: string; reviewerId?: string
  estimatedHours?: number; actualHours?: number; dueDate?: string
  childTasks?: { id: string; title: string; status: string; assignee?: { name: string } }[]
  reviews?: { id: string; action: string; reviewer?: { name: string }; comment?: string; createdAt: string }[]
  taskTags?: { tag: { id: string; name: string; color?: string | null } }[]
}

interface MeInfo {
  id: string; name: string; roles?: { id: string; name: string; code: string }[]
}

export default function TaskDetailPage() {
  const params = useParams()
  const [task, setTask] = useState<TaskDetail | null>(null)
  const [me, setMe] = useState<MeInfo | null>(null)
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [addingSubtask, setAddingSubtask] = useState(false)

  const fetchTask = useCallback(() => {
    fetch(`/api/v1/tasks/${params.id}`)
      .then((r) => r.json())
      .then((json) => setTask(json.data))
  }, [params.id])

  useEffect(() => {
    fetchTask()
    fetch('/api/v1/auth/me')
      .then((r) => r.json())
      .then((j) => setMe(j.data))
      .catch(() => {})
  }, [fetchTask])

  async function addSubtask() {
    const title = newSubtaskTitle.trim()
    if (!title) return
    setAddingSubtask(true)
    try {
      await fetch(`/api/v1/tasks/${params.id}/subtasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      })
      setNewSubtaskTitle('')
      fetchTask()
    } finally {
      setAddingSubtask(false)
    }
  }

  if (!task) return <div className="p-6 text-muted-foreground">Loading...</div>

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <StateBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
        </div>
        {me && !['completed', 'cancelled', 'rejected'].includes(task.status) && (
          <div className="mb-6">
            <TaskActionBar task={task} me={me} onRefresh={fetchTask} />
          </div>
        )}
        <h1 className="text-2xl font-bold text-foreground mb-4">{task.title}</h1>
        {task.description && (
          <p className="text-sm text-muted-foreground mb-6 whitespace-pre-wrap">{task.description}</p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader><CardTitle className="text-base">任务信息</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">负责人</span><span>{task.assignee?.name || '未分配'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">审核人</span><span>{task.reviewer?.name || '未确定'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">创建人</span><span>{task.creator?.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">所属项目</span><span>{task.project?.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">预估工时</span><span>{task.estimatedHours ? `${task.estimatedHours}h` : '-'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">实际工时</span><span>{task.actualHours ? `${task.actualHours}h` : '-'}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">截止日期</span><span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('zh-CN') : '-'}</span></div>
              <div className="pt-2 border-t border-[#2a2f3a]">
                <span className="text-xs text-muted-foreground mb-1 block">标签</span>
                <TagSelector projectId={task.projectId ?? ''} taskId={task.id} onChanged={fetchTask} />
              </div>
            </CardContent>
          </Card>
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle className="text-base">审核记录</CardTitle></CardHeader>
              <CardContent>
                {task.reviews?.length ? (
                  <div className="space-y-3">
                    {task.reviews.map((r) => (
                      <div key={r.id} className="flex items-start gap-3 text-sm border-b border-border pb-2">
                        <Badge variant={r.action === 'approve' ? 'secondary' : 'destructive'}>
                          {r.action === 'approve' ? '通过' : '驳回'}
                        </Badge>
                        <span className="text-muted-foreground">{r.reviewer?.name}</span>
                        {r.comment && <span className="text-muted-foreground">— {r.comment}</span>}
                        <span className="text-muted-foreground text-xs">{new Date(r.createdAt).toLocaleString('zh-CN')}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">暂无审核记录</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">子任务</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {task.childTasks?.length ? (
                  task.childTasks.map((st) => (
                    <div key={st.id} className="flex items-center gap-2 py-1 text-sm">
                      <StateBadge status={st.status} />
                      <span>{st.title}</span>
                      <span className="text-muted-foreground text-xs">{st.assignee?.name}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">暂无子任务</p>
                )}
                <div className="flex items-center gap-2 pt-2">
                  <Input
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    placeholder="输入子任务标题..."
                    className="h-8 text-sm"
                    onKeyDown={(e) => { if (e.key === 'Enter') addSubtask() }}
                  />
                  <Button size="sm" onClick={addSubtask} disabled={addingSubtask || !newSubtaskTitle.trim()}>
                    {addingSubtask ? '添加中...' : '添加'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
