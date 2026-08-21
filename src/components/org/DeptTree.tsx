'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ChevronRight, Building2, CircleDot, Circle } from 'lucide-react'

interface DeptNode {
  id: string; name: string; userCount: number; childCount: number; children?: DeptNode[]
}

async function fetchDeptTree(): Promise<DeptNode[]> {
  const res = await fetch('/api/v1/departments')
  const json = await res.json()
  const list: { id: string; name: string; parentId?: string | null; userCount?: number; childCount?: number }[] = json.data || []
  const map = new Map<string, DeptNode>()
  list.forEach((d) => map.set(d.id, { id: d.id, name: d.name, userCount: d.userCount ?? 0, childCount: d.childCount ?? 0, children: [] }))
  const roots: DeptNode[] = []
  list.forEach((d) => {
    const node = map.get(d.id)!
    if (d.parentId) map.get(d.parentId)?.children?.push(node)
    else roots.push(node)
  })
  return roots
}

interface DeptTreeProps {
  selectedId?: string
  onSelect?: (id: string) => void
}

export default function DeptTree({ selectedId, onSelect }: DeptTreeProps) {
  const [tree, setTree] = useState<DeptNode[]>([])
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchDeptTree().then(data => {
      setTree(data)
      // Auto-expand all parent nodes on initial load (matches prototype behavior)
      const ids = new Set<string>()
      function walk(nodes: DeptNode[]) {
        for (const n of nodes) {
          if ((n.children?.length || 0) > 0) ids.add(n.id)
          if (n.children) walk(n.children)
        }
      }
      walk(data)
      setExpanded(ids)
    })
  }, [])

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Compute totals
  function countAll(nodes: DeptNode[]): { depts: number; members: number } {
    let depts = 0, members = 0
    function walk(list: DeptNode[]) {
      for (const n of list) {
        depts++
        members += n.userCount
        if (n.children) walk(n.children)
      }
    }
    walk(nodes)
    return { depts, members }
  }
  const totals = countAll(tree)

  function renderNode(node: DeptNode, depth: number) {
    const isOpen = expanded.has(node.id)
    const hasKids = (node.children?.length || 0) > 0
    const isSelected = selectedId === node.id

    return (
      <li key={node.id} className={!isOpen ? 'collapsed' : ''}>
        <div
          className={`tn ${isSelected ? 'selected' : ''}`}
          style={{ paddingLeft: `${8 + depth * 22}px` }}
        >
          {hasKids ? (
            <span className="chev" onClick={(e) => { e.stopPropagation(); toggle(node.id) }}>
              <ChevronRight size={14} />
            </span>
          ) : (
            <span className="leaf-spacer" />
          )}
          {hasKids ? (
            <Building2 size={14} style={{ flexShrink: 0 }} />
          ) : isSelected ? (
            <CircleDot size={12} style={{ color: '#6366f1', flexShrink: 0 }} />
          ) : (
            <Circle size={12} style={{ flexShrink: 0 }} />
          )}
          <Link
            href={`/org/departments/${node.id}`}
            style={{ flex: 1 }}
            onClick={() => onSelect?.(node.id)}
          >
            {node.name}
          </Link>
          <span className="proto-t-xs proto-t-ter">{node.userCount}人</span>
        </div>
        {isOpen && hasKids && (
          <ul>
            {node.children!.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    )
  }

  return (
    <div className="proto-card" style={{ height: '100%' }}>
      <div className="proto-card-head">
        <div className="proto-card-title">部门树</div>
        <span className="proto-pill">{totals.depts} 部门 · {totals.members} 成员</span>
      </div>
      <div className="proto-card-body">
        <div className="proto-tree">
          {tree.length > 0 ? (
            <ul>
              {tree.map((node) => renderNode(node, 0))}
            </ul>
          ) : (
            <div className="proto-empty" style={{ padding: 24 }}>
              <Building2 className="e-icon" size={40} />
              <div className="e-title">暂无部门</div>
              <div className="e-desc">点击「新建部门」创建组织架构</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
