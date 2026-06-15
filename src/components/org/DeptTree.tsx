'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface DeptNode {
  id: string; name: string; userCount: number; childCount: number; children?: DeptNode[]
}

async function fetchDeptTree(): Promise<DeptNode[]> {
  const res = await fetch('/api/v1/departments')
  const json = await res.json()
  const list = json.data
  const map = new Map<string, DeptNode>()
  list.forEach((d: any) => map.set(d.id, { id: d.id, name: d.name, userCount: d.userCount, childCount: d.childCount, children: [] }))
  const roots: DeptNode[] = []
  list.forEach((d: any) => {
    const node = map.get(d.id)!
    if (d.parentId) map.get(d.parentId)?.children?.push(node)
    else roots.push(node)
  })
  return roots
}

export default function DeptTree() {
  const [tree, setTree] = useState<DeptNode[]>([])
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  useEffect(() => { fetchDeptTree().then(setTree) }, [])
  function toggle(id: string) {
    setExpanded(prev => { const next = new Set(prev); if (next.has(id)) { next.delete(id) } else { next.add(id) }; return next })
  }
  function renderNode(node: DeptNode, depth: number) {
    const isOpen = expanded.has(node.id)
    const hasKids = (node.children?.length || 0) > 0
    return (
      <div key={node.id}>
        <div className="flex items-center gap-2 py-1 px-2 hover:bg-gray-50 rounded cursor-pointer" style={{ paddingLeft: `${12 + depth * 16}px` }}>
          {hasKids && <button onClick={() => toggle(node.id)} className="text-gray-400 text-xs w-4">{isOpen ? '▼' : '▶'}</button>}
          {!hasKids && <span className="w-4" />}
          <Link href={`/org/departments/${node.id}`} className="flex-1 text-sm text-gray-700 hover:text-blue-600">{node.name}</Link>
          <span className="text-xs text-gray-400">{node.userCount}人</span>
        </div>
        {isOpen && node.children?.map(child => renderNode(child, depth + 1))}
      </div>
    )
  }
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-gray-800">部门结构</h2>
        <Link href="/org/departments/new" className="text-sm text-blue-600 hover:text-blue-800">+ 新建</Link>
      </div>
      {tree.map(node => renderNode(node, 0))}
    </div>
  )
}
