import Link from 'next/link'

async function getProject(id: string) {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
  const res = await fetch(`${baseUrl}/api/v1/projects/${id}`, { cache: 'no-store' })
  return (await res.json()).data
}

export default async function ProjectDetail({ params }: { params: { id: string } }) {
  const project = await getProject(params.id)

  return (
    <div className="p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/projects" className="text-gray-400 hover:text-gray-600">← 返回</Link>
        <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
        <span className={`px-2 py-0.5 rounded text-xs ${project.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
          {project.status === 'active' ? '进行中' : project.status}
        </span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white rounded-lg border border-gray-200 p-5">
            <h2 className="font-semibold mb-3">项目描述</h2>
            <p className="text-sm text-gray-600">{project.description || '暂无描述'}</p>
          </section>
        </div>
        <div className="space-y-4">
          <section className="bg-white rounded-lg border border-gray-200 p-5">
            <h2 className="font-semibold mb-3">项目信息</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-gray-500">负责人</dt><dd>{project.leader?.name}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">产品线</dt><dd>{project.productLine?.name || '-'}</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">成员</dt><dd>{project._count.members}人</dd></div>
              <div className="flex justify-between"><dt className="text-gray-500">任务</dt><dd>{project._count.tasks}</dd></div>
            </dl>
          </section>
          <div className="flex gap-2">
            <Link href={`/projects/${params.id}/board`} className="flex-1 text-center px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">看板</Link>
            <Link href={`/projects/${params.id}/settings`} className="flex-1 text-center px-4 py-2 border border-gray-300 text-sm rounded-md hover:bg-gray-50">设置</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
