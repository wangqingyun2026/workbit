import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

interface ProjectCardProps {
  id: string; name: string; description?: string; status: string
  owner: { id: string; name: string; avatar?: string }
  productLine?: { id: string; name: string } | null
  _count: { members: number; tasks: number }
}

// 项目 6 态色（PRD §6.4）
const STATUS: Record<string, { label: string; color: string }> = {
  pending_approval: { label: '待立项', color: 'var(--task-pending-approval)' },
  active: { label: '进行中', color: 'var(--task-in-progress)' },
  completed: { label: '已完成', color: 'var(--task-completed)' },
  archived: { label: '已归档', color: 'var(--task-unplanned)' },
  cancelled: { label: '已中止', color: 'var(--task-cancelled)' },
  rejected: { label: '已驳回', color: 'var(--task-rejected)' },
}

export default function ProjectCard({ id, name, description, status, owner, productLine, _count }: ProjectCardProps) {
  const s = STATUS[status] || { label: status, color: 'var(--text-tertiary)' }
  return (
    <Link href={`/projects/${id}`} className="block group">
      <Card className="transition-all duration-200 group-hover:shadow-md group-hover:border-primary/40">
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base">{name}</CardTitle>
            <Badge
              variant="outline"
              className="border-transparent shrink-0"
              style={{ backgroundColor: `color-mix(in srgb, ${s.color} 15%, transparent)`, color: s.color }}
            >
              {s.label}
            </Badge>
          </div>
          {description && <CardDescription className="line-clamp-2">{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Avatar className="size-5">
              <AvatarFallback className="text-[10px] bg-secondary text-secondary-foreground">{owner.name?.[0] ?? '?'}</AvatarFallback>
            </Avatar>
            <span>{owner.name}</span>
            {productLine && <span className="text-muted-foreground/70">· {productLine.name}</span>}
          </div>
        </CardContent>
        <CardFooter className="text-xs text-muted-foreground justify-between">
          <span>{_count.members} 成员</span>
          <span>{_count.tasks} 任务</span>
        </CardFooter>
      </Card>
    </Link>
  )
}
