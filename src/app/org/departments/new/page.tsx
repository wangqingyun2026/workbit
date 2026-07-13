'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Building2,
  FolderTree,
  Hash,
  ChevronDown,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

function NewDepartmentForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [name, setName] = useState('')
  const [parentId, setParentId] = useState(searchParams.get('parentId') || '')
  const [sort, setSort] = useState(0)
  const [departments, setDepartments] = useState<any[]>([])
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
        setError(json.error || '创建失败')
      }
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  // Build a flat list with indentation for the parent selector
  function renderDeptOptions(depts: any[], level = 0): React.ReactNode[] {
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
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <CheckCircle2 size={48} className="mx-auto text-green-400 mb-4" />
          <h2 className="text-xl font-bold text-[#f1f5f9] mb-2">部门创建成功</h2>
          <p className="text-sm text-[#94a3b8]">正在跳转...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/org" className="text-[#64748b] hover:text-[#94a3b8] transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#f1f5f9]">新建部门</h1>
          <p className="text-sm text-[#64748b] mt-0.5">在组织架构中创建新部门</p>
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-xl border border-[#252833] bg-[#1a1d26] p-6">
        {error && (
          <div className="flex items-center gap-2 p-3 mb-6 rounded-lg bg-destructive/100/10 border border-red-500/20 text-red-400 text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Department Name */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
              部门名称 <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Building2
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
              />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="如：技术部、产品部、设计部"
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] placeholder-[#475569] focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
          </div>

          {/* Parent Department */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
              上级部门
            </label>
            <div className="relative">
              <FolderTree
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
              />
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full pl-9 pr-8 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 transition-colors appearance-none"
              >
                <option value="">无（顶级部门）</option>
                {renderDeptOptions(rootDepts)}
              </select>
              <ChevronDown
                size={16}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] pointer-events-none"
              />
            </div>
            <p className="text-xs text-[#475569] mt-1.5">
              留空则创建为顶级部门
            </p>
          </div>

          {/* Sort Order */}
          <div>
            <label className="block text-sm font-medium text-[#e2e8f0] mb-2">
              排序
            </label>
            <div className="relative">
              <Hash
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#475569]"
              />
              <input
                type="number"
                value={sort}
                onChange={(e) => setSort(parseInt(e.target.value) || 0)}
                min={0}
                className="w-full pl-9 pr-4 py-2.5 text-sm bg-[#252833] border border-[#333847] rounded-lg text-[#e2e8f0] focus:outline-none focus:border-indigo-500 transition-colors"
              />
            </div>
            <p className="text-xs text-[#475569] mt-1.5">
              数字越小越靠前
            </p>
          </div>

          {/* Preview */}
          {name && (
            <div className="rounded-lg bg-[#252833] p-4">
              <p className="text-xs text-[#64748b] mb-2">预览</p>
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-indigo-400" />
                <span className="text-sm text-[#e2e8f0]">{name}</span>
                {parentId && (
                  <>
                    <span className="text-[#333847]">·</span>
                    <span className="text-xs text-[#64748b]">
                      隶属于 {departments.find((d) => d.id === parentId)?.name}
                    </span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={16} />
              {loading ? '创建中...' : '创建部门'}
            </button>
            <Link
              href="/org"
              className="px-5 py-2.5 text-sm text-[#94a3b8] border border-[#333847] rounded-lg hover:bg-[#252833] transition-colors"
            >
              取消
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function NewDepartmentPage() {
  // useSearchParams requires a Suspense boundary for static prerender.
  return (
    <Suspense fallback={null}>
      <NewDepartmentForm />
    </Suspense>
  )
}
