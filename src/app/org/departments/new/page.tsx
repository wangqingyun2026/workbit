'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft, Building2, Plus, CheckCircle2, AlertCircle, Info,
} from 'lucide-react'

function NewDepartmentForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [name, setName] = useState('')
  const [parentId, setParentId] = useState(searchParams.get('parentId') || '')
  const [sort, setSort] = useState(0)
  const [departments, setDepartments] = useState<{ id: string; name: string; parentId?: string | null }[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetch('/api/v1/departments')
      .then((r) => r.json())
      .then((json) => setDepartments(json.data || []))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      setError('请输入部门名称')
      return
    }
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/v1/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          parentId: parentId || null,
          sort,
        }),
      })
      const json = await res.json()
      if (res.ok) {
        setSuccess(true)
        setTimeout(() => router.push(`/org/departments/${json.data.id}`), 1000)
      } else {
        setError(json.message || '创建失败')
      }
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  // Build a flat list with indentation for the parent selector
  function renderDeptOptions(depts: { id: string; name: string; parentId?: string | null }[], level = 0): React.ReactNode[] {
    return depts.flatMap((d) => [
      <option key={d.id} value={d.id}>
        {'　'.repeat(level)}{level > 0 ? '└ ' : ''}{d.name}
      </option>,
      ...renderDeptOptions(
        departments.filter((c) => c.parentId === d.id),
        level + 1
      ),
    ])
  }

  const rootDepts = departments.filter((d) => !d.parentId)

  if (success) {
    return (
      <div style={{ padding: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <CheckCircle2 size={48} style={{ color: '#22c55e', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>部门创建成功</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>正在跳转...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: 24, maxWidth: 640, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <Link href="/org" style={{ color: 'var(--text-tertiary)', display: 'flex' }}>
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-.015em' }}>新建部门</h1>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>在组织架构中创建新部门</div>
        </div>
      </div>

      {/* Form Card */}
      <div className="proto-card" style={{ padding: 24 }}>
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', marginBottom: 20, borderRadius: 8, background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#fca5a5', fontSize: 13 }}>
            <AlertCircle size={16} />{error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Department Name */}
          <div className="proto-field">
            <label>部门名称 <span className="req">*</span></label>
            <input
              className="proto-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如：技术部、产品部、设计部"
            />
          </div>

          {/* Parent Department */}
          <div className="proto-field">
            <label>上级部门</label>
            <select
              className="proto-select"
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
            >
              <option value="">无（顶级部门）</option>
              {renderDeptOptions(rootDepts)}
            </select>
            <div className="helper">留空则创建为顶级部门</div>
          </div>

          {/* Sort Order */}
          <div className="proto-field">
            <label>排序</label>
            <input
              className="proto-input"
              type="number"
              value={sort}
              onChange={(e) => setSort(parseInt(e.target.value) || 0)}
              min={0}
            />
            <div className="helper">数字越小越靠前</div>
          </div>

          {/* Info */}
          <div className="proto-t-xs proto-t-ter" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16 }}>
            <Info size={13} />新建后 path 自动按上级层级生成
          </div>

          {/* Preview */}
          {name && (
            <div style={{ background: 'var(--bg-raised)', borderRadius: 8, padding: 16, marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 8 }}>预览</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={16} style={{ color: '#6366f1' }} />
                <span style={{ fontSize: 13, color: 'var(--text-primary)' }}>{name}</span>
                {parentId && (
                  <>
                    <span style={{ color: '#333845' }}>·</span>
                    <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                      隶属于 {departments.find((d) => d.id === parentId)?.name}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="submit"
              className="proto-btn primary"
              disabled={loading}
              style={loading ? { opacity: .5, cursor: 'not-allowed' } : {}}
            >
              <Plus size={14} />
              {loading ? '创建中...' : '创建部门'}
            </button>
            <Link href="/org" className="proto-btn secondary">取消</Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewDepartmentPage() {
  return (
    <Suspense fallback={null}>
      <NewDepartmentForm />
    </Suspense>
  )
}
