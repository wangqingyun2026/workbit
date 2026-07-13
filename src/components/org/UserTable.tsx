'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface User {
  id: string; name: string; email: string; department?: { id: string; name: string }
  position?: string; status: string; avatar?: string
  userRoles: { role: { id: string; name: string; code: string } }[]
}

export default function UserTable() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetch(`/api/v1/users?page=${page}&pageSize=20`)
      .then((r) => r.json())
      .then((json) => {
        setUsers(json.data.list)
        setTotal(json.data.total)
      })
  }, [page])

  return (
    <Card className="overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <h2 className="font-semibold">人员列表</h2>
        <Link href="/org/users/invite" className={cn(buttonVariants({ size: 'sm' }))}>
          + 新增人员
        </Link>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent border-border">
            <TableHead>姓名</TableHead>
            <TableHead>邮箱</TableHead>
            <TableHead>部门</TableHead>
            <TableHead>职位</TableHead>
            <TableHead>角色</TableHead>
            <TableHead>状态</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell>
                <Link href={`/org/users/${u.id}`} className="text-primary hover:underline font-medium">
                  {u.name}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell className="text-muted-foreground">{u.department?.name || '-'}</TableCell>
              <TableCell className="text-muted-foreground">{u.position || '-'}</TableCell>
              <TableCell>
                <div className="flex gap-1 flex-wrap">
                  {u.userRoles.map((r) => (
                    <Badge key={r.role.id} variant="secondary" className="text-xs">
                      {r.role.name}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className="border-transparent"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${u.status === 'active' ? 'var(--success)' : 'var(--danger)'} 15%, transparent)`,
                    color: u.status === 'active' ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  {u.status === 'active' ? '活跃' : '停用'}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="p-4 border-t border-border flex items-center justify-between text-sm text-muted-foreground">
        <span>共 {total} 人</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            上一页
          </Button>
          <Button variant="outline" size="sm" disabled={page * 20 >= total} onClick={() => setPage((p) => p + 1)}>
            下一页
          </Button>
        </div>
      </div>
    </Card>
  )
}
