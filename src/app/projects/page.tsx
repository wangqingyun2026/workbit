'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ProjectCard from '@/components/project/ProjectCard'

export default function ProjectsPage() {
  const [projects, setProjects] = useState([])
  const [status, setStatus] = useState('')
  useEffect(() => {
    fetch(`/api/v1/projects?${status ? `status=${status}` : ''}`)
      .then(r => r.json()).then(json => setProjects(json.data.list || []))
  }, [status])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">项目</h1>
        <Link href="/projects/new" className="px-4 py-2 bg-primary text-white text-sm rounded-md hover:bg-primary/80">+ 新建项目</Link>
      </div>
      <div className="flex gap-2 mb-4">
        {['', 'active', 'completed', 'archived'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={`px-3 py-1.5 text-sm rounded-md ${status === s ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-muted-foreground/10'}`}>
            {s === '' ? '全部' : s === 'active' ? '进行中' : s === 'completed' ? '已完成' : '已归档'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((p: any) => <ProjectCard key={p.id} {...p} />)}
      </div>
    </div>
  )
}
