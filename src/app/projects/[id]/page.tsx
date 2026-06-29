import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { ApprovalProgress } from '@/components/project/ApprovalProgress'

async function getProject(id: string) {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const res = await fetch(`${baseUrl}/api/v1/projects/${id}`, { cache: 'no-store' })
  return (await res.json()).data
}

const STATUS: Record<string, string> = {
  active: '进行中', completed: '已完成', archived: '已归档',
  pending_approval: '待立项', cancelled: '已中止', rejected: '已驳回',
}

export default async function ProjectDetail({ params }: { params: { id: string } }) {
  const project = await getProject(params.id)
  const statusLabel = STATUS[project.status] || project.status

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/projects" className="text-muted-foreground hover:text-foreground">← 返回</Link>
        <h1 className="text-2xl font-bold text-foreground">{project.name}</h1>
        <Badge variant="secondary">{statusLabel}</Badge>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">项目描述</CardTitle></CardHeader>
            <CardContent><p className="text-sm text-muted-foreground">{project.description || '暂无描述'}</p></CardContent>
          </Card>
          {project.approvals && project.approvals.length > 0 && (
            <ApprovalProgress
              projectId={params.id}
              projectStatus={project.status}
              approvals={project.approvals}
              currentApprovalLevel={project.currentApprovalLevel}
              currentApproverId={project.currentApproverId}
            />
          )}
        </div>
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">项目信息</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted-foreground">负责人</dt><dd>{project.owner?.name ?? project.leader?.name}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">产品线</dt><dd>{project.productLine?.name || '-'}</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">成员</dt><dd>{project._count.members}人</dd></div>
                <div className="flex justify-between"><dt className="text-muted-foreground">任务</dt><dd>{project._count.tasks}</dd></div>
              </dl>
            </CardContent>
          </Card>
          <div className="flex gap-2">
            <Link href={`/projects/${params.id}/board`} className={cn(buttonVariants({ className: 'flex-1' }))}>看板</Link>
            <Link href={`/projects/${params.id}/settings`} className={cn(buttonVariants({ variant: 'outline', className: 'flex-1' }))}>设置</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
