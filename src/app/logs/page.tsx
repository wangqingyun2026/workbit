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
      <h1 className="text-2xl font-bold text-foreground mb-6">操作日志</h1>
      <div className="bg-card rounded-lg border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-muted-foreground">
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
                <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                  暂无日志记录
                </td>
              </tr>
            )}
            {logs.map((log: any) => (
              <tr key={log.id} className="border-t border-border hover:bg-secondary/40">
                <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString('zh-CN')}
                </td>
                <td className="px-4 py-3">{log.user?.name}</td>
                <td className="px-4 py-3">
                  <span className="px-1.5 py-0.5 rounded text-xs text-muted-foreground/10 text-muted-foreground">
                    {log.action}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {log.entityType} · {log.entityId?.substring(0, 8)}...
                </td>
                <td className="px-4 py-3 text-muted-foreground text-xs max-w-xs truncate">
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
