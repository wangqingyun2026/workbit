'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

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
      .then(r => r.json()).then(json => { setUsers(json.data.list); setTotal(json.data.total) })
  }, [page])

  return (
    <div className="bg-white rounded-lg border border-gray-200">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="font-semibold text-gray-800">人员列表</h2>
        <Link href="/org/users/invite" className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">+ 新增人员</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">姓名</th><th className="text-left px-4 py-3 font-medium">邮箱</th>
              <th className="text-left px-4 py-3 font-medium">部门</th><th className="text-left px-4 py-3 font-medium">职位</th>
              <th className="text-left px-4 py-3 font-medium">角色</th><th className="text-left px-4 py-3 font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3"><Link href={`/org/users/${u.id}`} className="text-blue-600 hover:underline font-medium">{u.name}</Link></td>
                <td className="px-4 py-3 text-gray-600">{u.email}</td>
                <td className="px-4 py-3 text-gray-600">{u.department?.name || '-'}</td>
                <td className="px-4 py-3 text-gray-600">{u.position || '-'}</td>
                <td className="px-4 py-3"><div className="flex gap-1">{u.userRoles.map(r => <span key={r.role.id} className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{r.role.name}</span>)}</div></td>
                <td className="px-4 py-3"><span className={`px-1.5 py-0.5 rounded text-xs ${u.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{u.status === 'active' ? '活跃' : '停用'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
        <span>共 {total} 人</span>
        <div className="flex gap-2">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border rounded disabled:opacity-30">上一页</button>
          <button disabled={page * 20 >= total} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border rounded disabled:opacity-30">下一页</button>
        </div>
      </div>
    </div>
  )
}
