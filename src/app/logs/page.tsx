'use client'
import { useState, useEffect } from 'react'
import { Download, FileText, Search } from 'lucide-react'

const ENTITY_TYPES = [
  { key: '', label: '全部类型' },
  { key: 'task', label: '任务' },
  { key: 'project', label: '项目' },
  { key: 'user', label: '用户' },
  { key: 'department', label: '部门' },
]

export default function LogsPage() {
  const [logs, setLogs] = useState<{ id: string; action: string; entityType: string; entityId: string; createdAt: string; detail?: Record<string, unknown> | string; hash?: string; user?: { name: string } }[]>([])
  const [loading, setLoading] = useState(true)
  const [entityType, setEntityType] = useState('')
  const [userId, setUserId] = useState('')

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (entityType) params.set('entityType', entityType)
    if (userId) params.set('userId', userId)
    params.set('pageSize', '50')
    fetch(`/api/v1/logs?${params}`).then(r => r.json()).then(json => {
      setLogs(json.data?.list || [])
      setLoading(false)
    })
  }, [entityType, userId])

  function handleExport() {
    const params = new URLSearchParams()
    if (entityType) params.set('entityType', entityType)
    window.open(`/api/v1/logs/export?${params}`, '_blank')
  }

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">操作日志</h1>
          <p className="text-sm text-[#64748b] mt-0.5">系统操作审计日志，哈希链校验可追溯</p>
        </div>
        <button onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors">
          <Download size={16} />导出 CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select value={entityType} onChange={e => setEntityType(e.target.value)}
          className="px-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0]">
          {ENTITY_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
        </select>
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]" />
          <input type="text" value={userId} onChange={e => setUserId(e.target.value)}
            placeholder="用户 ID..." className="w-40 pl-9 pr-3 py-2 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500" />
        </div>
        {(entityType || userId) && (
          <button onClick={() => { setEntityType(''); setUserId('') }}
            className="text-xs text-indigo-400 hover:text-indigo-300">清空筛选</button>
        )}
      </div>

      {/* Log Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-transparent" />
        </div>
      ) : (
        <div className="rounded-xl border border-[#252833] bg-[#1a1d26] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#252833] bg-[#0f1117]/40">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">时间</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">操作人</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">操作</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">对象</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">详情</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-[#64748b]">哈希校验</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <FileText size={32} className="mx-auto text-[#333847] mb-3" />
                      <p className="text-sm text-[#475569]">暂无日志记录</p>
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="border-b border-[#1e2130] hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3 text-xs text-[#64748b] whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('zh-CN')}
                      </td>
                      <td className="px-4 py-3 text-sm text-[#e2e8f0]">{log.user?.name || '系统'}</td>
                      <td className="px-4 py-3">
                        <span className="px-1.5 py-0.5 rounded text-xs bg-[#252833] text-[#94a3b8]">{log.action}</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#94a3b8]">
                        {log.entityType} · {log.entityId?.substring(0, 8)}...
                      </td>
                      <td className="px-4 py-3 text-xs text-[#64748b] max-w-[200px] truncate">
                        {typeof log.detail === 'string' ? log.detail : JSON.stringify(log.detail)}
                      </td>
                      <td className="px-4 py-3">
                        {log.hash ? (
                          <span className="text-[10px] text-green-400 font-mono">{log.hash.substring(0, 8)}...</span>
                        ) : (
                          <span className="text-[10px] text-[#475569]">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
