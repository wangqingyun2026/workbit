'use client'

import { Suspense, useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface ReviewItem {
  type: 'project' | 'task'
  id: string
  title: string
  createdAt: string
  meta: {
    owner?: { id: string; name: string }
    assignee?: { id: string; name: string }
    productLine?: { name: string }
    project?: { id: string; name: string }
    priority?: string
    status?: string
    currentApprovalLevel?: number
  }
}

const TABS = [
  { key: 'all', label: '全部' },
  { key: 'project', label: '项目立项' },
  { key: 'task', label: '任务审核' },
] as const

type TabKey = (typeof TABS)[number]['key']

function ApprovalsContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [items, setItems] = useState<ReviewItem[]>([])
  const [loading, setLoading] = useState(true)
  const [type, setType] = useState<TabKey>(
    (searchParams.get('type') as TabKey) || 'all',
  )

  const load = useCallback(async (t: string) => {
    setLoading(true)
    try {
      const url =
        t === 'all'
          ? '/api/v1/dashboard/review-queue'
          : `/api/v1/dashboard/review-queue?type=${t}`
      const res = await fetch(url)
      const json = await res.json()
      setItems(json.data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(type)
  }, [type, load])

  function handleTabChange(key: TabKey) {
    setType(key)
    const params = new URLSearchParams(window.location.search)
    if (key === 'all') {
      params.delete('type')
    } else {
      params.set('type', key)
    }
    router.replace(`/approvals${params.toString() ? `?${params}` : ''}`, {
      scroll: false,
    })
  }

  function navigateToDetail(item: ReviewItem) {
    router.push(
      item.type === 'project' ? `/projects/${item.id}` : `/tasks/${item.id}`,
    )
  }

  function getMetaInfo(item: ReviewItem): string {
    if (item.type === 'project') {
      const parts: string[] = []
      if (item.meta.owner?.name) parts.push(item.meta.owner.name)
      if (item.meta.productLine?.name) parts.push(item.meta.productLine.name)
      return parts.join(' · ')
    }
    const parts: string[] = []
    if (item.meta.assignee?.name) parts.push(item.meta.assignee.name)
    if (item.meta.project?.name) parts.push(item.meta.project.name)
    return parts.join(' · ')
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-foreground">待我审批</h1>

      {/* Tab bar */}
      <div className="flex gap-2">
        {TABS.map((tab) => (
          <Button
            key={tab.key}
            variant={type === tab.key ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleTabChange(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Items list */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              加载中...
            </CardContent>
          </Card>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              暂无待审批项
            </CardContent>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={`${item.type}-${item.id}`}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Badge
                    variant={
                      item.type === 'project' ? 'default' : 'secondary'
                    }
                  >
                    {item.type === 'project' ? '项目' : '任务'}
                  </Badge>
                  <div className="min-w-0">
                    <div className="font-medium truncate">{item.title}</div>
                    <div className="text-sm text-muted-foreground truncate">
                      {getMetaInfo(item)}
                      {' · '}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0 ml-3"
                  onClick={() => navigateToDetail(item)}
                >
                  去审批
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export default function ApprovalsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-foreground mb-4">
            待我审批
          </h1>
          <div className="text-muted-foreground">加载中...</div>
        </div>
      }
    >
      <ApprovalsContent />
    </Suspense>
  )
}
