'use client'

import { useState, useEffect } from 'react'

export default function LogsPage() {
  const [logs, setLogs] = useState([])

  useEffect(() => {
    fetch('/api/v1/logs')
      .then((r) => r.json())
      .then((json) => setLogs(json.data?.list || []))
  }, [])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">操作日志</h1>
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="text-left px-4 py-3 font-medium">时间</th>
              <th className="text-left px-4 py-3 font-medium">操作人</th>
              <th className="text-left px-4 py-3 font-medium">操作</th>
              <th className="text-left px-4 py-3 font-medium">对象类型</th>
              <th className="text-left px-4 py-3 font-medium">详情</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-gray-400">
                  暂无日志记录
                </td>
              </tr>
            )}
            {logs.map((log: any) => (
              <tr key={log.id} className="border-t border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 text-gray-400 text-xs whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString('zh-CN')}
                </td>
                <td className="px-4 py-3">{log.user?.name}</td>
                <td className="px-4 py-3">
                  <span className="px-1.5 py-0.5 rounded text-xs bg-gray-100 text-gray-700">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {log.entityType} · {log.entityId?.substring(0, 8)}...
                </td>
                <td className="px-4 py-3 text-gray-500 text-xs max-w-xs truncate">
                  {JSON.stringify(log.detail)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
