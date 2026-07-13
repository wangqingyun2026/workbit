'use client'

import { useState } from 'react'

interface GateDialogProps {
  open: boolean
  title: string
  description?: string
  fields: {
    name: string
    label: string
    type?: 'text' | 'number'
    required?: boolean
  }[]
  confirmLabel?: string
  confirmVariant?: 'default' | 'destructive'
  onConfirm: (values: Record<string, string>) => void
  onCancel: () => void
  loading?: boolean
}

export function GateDialog({
  open,
  title,
  description,
  fields,
  confirmLabel = '确认',
  confirmVariant = 'default',
  onConfirm,
  onCancel,
  loading,
}: GateDialogProps) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})

  if (!open) return null

  function validate() {
    const errs: Record<string, string> = {}
    for (const f of fields) {
      if (f.required && !values[f.name]) {
        errs[f.name] = `${f.label}必填`
      }
      if (f.type === 'number' && values[f.name]) {
        const n = parseFloat(values[f.name])
        if (isNaN(n) || n <= 0) errs[f.name] = '必须为正数'
      }
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  function handleConfirm() {
    if (!validate()) return
    onConfirm(values)
  }

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60" onClick={onCancel} />
      <div className="relative bg-[#1a1d26] border border-[#2a2f3a] rounded-xl shadow-2xl w-full max-w-md mx-4 p-6">
        <h3 className="text-lg font-semibold text-[#f1f5f9] mb-1">{title}</h3>
        {description && <p className="text-sm text-[#94a3b8] mb-4">{description}</p>}
        <div className="space-y-4">
          {fields.map((f) => (
            <div key={f.name}>
              <label className="block text-sm font-medium text-[#94a3b8] mb-1">
                {f.label}
                {f.required && <span className="text-red-500 ml-0.5">*</span>}
              </label>
              {f.type === 'number' ? (
                <input
                  type="number"
                   step="0.5"
                   min="0"
                  className="w-full rounded-md bg-[#0f1117] border border-[#2a2f3a] px-3 py-2 text-sm text-[#f1f5f9] placeholder:text-[#64748b] focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1]/40 outline-none"
                  placeholder={f.label}
                  value={values[f.name] || ''}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                />
              ) : (
                <input
                  type="text"
                  className="w-full rounded-md bg-[#0f1117] border border-[#2a2f3a] px-3 py-2 text-sm text-[#f1f5f9] placeholder:text-[#64748b] focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1]/40 outline-none"
                  placeholder={f.label}
                  value={values[f.name] || ''}
                  onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                />
              )}
              {errors[f.name] && (
                <p className="text-xs text-red-500 mt-1">{errors[f.name]}</p>
              )}
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-[#94a3b8] hover:text-[#f1f5f9] hover:bg-[#222632] rounded-md transition-colors disabled:opacity-50"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors disabled:opacity-50 ${
              confirmVariant === 'destructive'
                ? 'bg-red-500 text-white hover:bg-red-600'
                : 'bg-[#6366f1] text-white hover:bg-[#4f46e5]'
            }`}
          >
            {loading ? '处理中...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
