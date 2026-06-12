'use client'
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { StateBadge, PriorityBadge } from '@/components/task/StateBadge'

export default function TaskDetailPage() {
  const params = useParams()
  const [task, setTask] = useState<any>(null)

  useEffect(() => {
    fetch(`/api/v1/tasks/${params.id}`)
      .then(r => r.json()).then(json => setTask(json.data))
  }, [params.id])

  if (!task) return <div className="p-6">Loading...</div>

  async function handleTransition(action: string, extra: any = {}) {
    const res = await fetch(`/api/v1/tasks/${params.id}/${action}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(extra),
    })
    if (res.ok) { const json = await res.json(); setTask(json.data) }
    else { const err = await res.json(); alert(err.message) }
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <StateBadge status={task.status} /><PriorityBadge priority={task.priority} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{task.title}</h1>
        {task.description && <p className="text-sm text-gray-600 mb-6 whitespace-pre-wrap">{task.description}</p>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-3 text-sm">
            <h3 className="font-semibold mb-2">任务信息</h3>
            <div className="flex justify-between"><span className="text-gray-500">负责人</span><span>{task.assignee?.name || '未分配'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">审核人</span><span>{task.reviewer?.name || '未确定'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">创建人</span><span>{task.creator?.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">所属项目</span><span>{task.project?.name}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">预估工时</span><span>{task.estimatedHours ? `${task.estimatedHours}h` : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">实际工时</span><span>{task.actualHours ? `${task.actualHours}h` : '-'}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">截止日期</span><span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('zh-CN') : '-'}</span></div>
          </div>
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-5">
              <h3 className="font-semibold mb-3">审核记录</h3>
              {task.reviews?.length > 0 ? (
                <div className="space-y-3">
                  {task.reviews.map((r: any) => (
                    <div key={r.id} className="flex items-start gap-3 text-sm border-b border-gray-50 pb-2">
                      <span className={`px-1.5 py-0.5 rounded text-xs ${r.action === 'approve' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {r.action === 'approve' ? '通过' : '驳回'}
                      </span>
                      <span className="text-gray-500">{r.reviewer?.name}</span>
                      {r.comment && <span className="text-gray-600">— {r.comment}</span>}
                      <span className="text-gray-400 text-xs">{new Date(r.createdAt).toLocaleString('zh-CN')}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-gray-400">暂无审核记录</p>}
            </div>
            {task.childTasks?.length > 0 && (
              <div className="bg-white rounded-lg border border-gray-200 p-5">
                <h3 className="font-semibold mb-3">子任务</h3>
                {task.childTasks.map((st: any) => (
                  <div key={st.id} className="flex items-center gap-2 py-1 text-sm">
                    <StateBadge status={st.status} /><span>{st.title}</span>
                    <span className="text-gray-400 text-xs">{st.assignee?.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
