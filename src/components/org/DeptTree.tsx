'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ChevronRight, ChevronDown } from 'lucide-react'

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
  useEffect(() => {
    fetchDeptTree().then(setTree)
  }, [])
  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function renderNode(node: DeptNode, depth: number) {
    const isOpen = expanded.has(node.id)
    const hasKids = (node.children?.length || 0) > 0
    return (
      <div key={node.id}>
        <div
          className="flex items-center gap-1 py-1 px-2 rounded-md hover:bg-accent/60"
          style={{ paddingLeft: `${depth * 16}px` }}
        >
          <Button
            variant="ghost"
            size="icon"
            className="size-5 p-0 shrink-0"
            onClick={() => hasKids && toggle(node.id)}
            disabled={!hasKids}
            aria-label={isOpen ? '收起' : '展开'}
          >
            {hasKids && (isOpen ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />)}
          </Button>
          <Link href={`/org/departments/${node.id}`} className="flex-1 text-sm text-foreground hover:text-primary">
            {node.name}
          </Link>
          <span className="text-xs text-muted-foreground">{node.userCount}人</span>
        </div>
        {isOpen && node.children?.map((child) => renderNode(child, depth + 1))}
      </div>
    )
  }
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold">部门结构</h2>
        <Link href="/org/departments/new" className={cn(buttonVariants({ variant: 'link', size: 'sm' }))}>
          + 新建
        </Link>
      </div>
      {tree.map((node) => renderNode(node, 0))}
    </Card>
  )
}
