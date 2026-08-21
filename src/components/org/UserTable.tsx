'use client'
import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'

interface User {
  id: string; name: string; email: string; department?: { id: string; name: string }
  position?: string; status: string; avatar?: string
  userRoles: { role: { id: string; name: string; code: string } }[]
}

export default function UserTable() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (search.trim()) params.set('search', search.trim())
    const res = await fetch(`/api/v1/users?${params}`)
    const json = await res.json()
    setUsers(json.data?.list || [])
    setTotal(json.data?.total || 0)
    setLoading(false)
  }, [page, search])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      if (page !== 1) setPage(1)
      else fetchUsers()
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  const totalPages = Math.ceil(total / 20)

  return (
    <div className="proto-card" style={{ overflow: 'hidden' }}>
      <div className="proto-card-head">
        <div className="proto-card-title">用户列表</div>
        <div className="proto-search" style={{ maxWidth: 240 }}>
          <Search size={14} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          <input
            placeholder="搜索姓名 / 邮箱"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>
      <div className="proto-card-body" style={{ padding: 0, overflowX: 'auto' }}>
        <table className="proto-table">
          <thead>
            <tr>
              <th>姓名</th>
              <th>部门</th>
              <th>角色</th>
              <th>状态</th>
              <th>邮箱</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 32 }}>
                  <div style={{ width: 24, height: 24, border: '2px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite', margin: '0 auto' }} />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 32 }}>
                  <div className="proto-t-ter" style={{ fontSize: 13 }}>暂无用户</div>
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>
                      <Link href={`/org/users/${u.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {u.name}
                      </Link>
                    </b>
                  </td>
                  <td>{u.department?.name || <span className="proto-t-ter">-</span>}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {u.userRoles?.map((r) => (
                        <span key={r.role.id} className="proto-tag accent" style={{ fontSize: 10 }}>
                          {r.role.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span className={`proto-tag ${u.status === 'active' ? 't-completed' : 't-danger'}`}>
                      <span className="dot"></span>
                      {u.status === 'active' ? 'active' : 'disabled'}
                    </span>
                  </td>
                  <td className="proto-mono" style={{ fontSize: 12 }}>{u.email}</td>
                  <td>
                    <Link href={`/org/users/${u.id}`} className="proto-btn ghost sm">
                      详情
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Pagination */}
      <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, color: 'var(--text-tertiary)' }}>
        <span>共 {total} 人</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="proto-btn ghost sm"
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
            style={page <= 1 ? { opacity: .4, pointerEvents: 'none' } : {}}
          >
            <ChevronLeft size={14} />上一页
          </button>
          <span style={{ display: 'flex', alignItems: 'center', padding: '0 4px' }}>{page} / {totalPages || 1}</span>
          <button
            className="proto-btn ghost sm"
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            style={page >= totalPages ? { opacity: .4, pointerEvents: 'none' } : {}}
          >
            下一页<ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}
