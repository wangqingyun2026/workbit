import Link from 'next/link'

interface ProjectCardProps {
  id: string; name: string; description?: string; status: string
  leader: { id: string; name: string; avatar?: string }
  productLine?: { id: string; name: string } | null
  _count: { members: number; tasks: number }
}

const STATUS_LABELS: Record<string, string> = { active: '进行中', archived: '已归档', completed: '已完成' }
const STATUS_COLORS: Record<string, string> = { active: 'bg-green-50 text-green-700', archived: 'bg-gray-100 text-gray-500', completed: 'bg-blue-50 text-blue-700' }

export default function ProjectCard({ id, name, description, status, leader, productLine, _count }: ProjectCardProps) {
  return (
    <Link href={`/projects/${id}`} className="block bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-semibold text-gray-900">{name}</h3>
        <span className={`px-2 py-0.5 rounded text-xs ${STATUS_COLORS[status]}`}>{STATUS_LABELS[status]}</span>
      </div>
      {description && <p className="text-sm text-gray-500 line-clamp-2 mb-3">{description}</p>}
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span>👤 {leader.name}</span>
        {productLine && <span>📦 {productLine.name}</span>}
        <span>👥 {_count.members}人</span>
        <span>✅ {_count.tasks}任务</span>
      </div>
    </Link>
  )
}
