'use client'

import { useEffect, useState, createContext, useContext, useCallback, type ReactNode } from 'react'
import { setGlobalToast } from '@/lib/api-client'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ */
/*  类型                                                               */
/* ------------------------------------------------------------------ */

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  type: ToastType
  message: string
  /** 副标题（可选）——对齐原型 app.js `toast(msg, type, sub)` 契约 */
  sub?: string
}

interface ToastContextValue {
  toast: (type: ToastType, message: string, sub?: string) => void
  toasts: Toast[]
  remove: (id: string) => void
}

/* ------------------------------------------------------------------ */
/*  Context                                                            */
/* ------------------------------------------------------------------ */

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
  toasts: [],
  remove: () => {},
})

export function useToastContext(): ToastContextValue {
  return useContext(ToastContext)
}

/* ------------------------------------------------------------------ */
/*  样式映射                                                           */
/* ------------------------------------------------------------------ */

const iconMap: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  warning: '⚠',
  info: 'ℹ',
}

const colorMap: Record<ToastType, string> = {
  success: 'bg-green-500',
  error: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-blue-500',
}

const borderMap: Record<ToastType, string> = {
  success: 'border-green-500/30',
  error: 'border-red-500/30',
  warning: 'border-amber-500/30',
  info: 'border-blue-500/30',
}

/* ------------------------------------------------------------------ */
/*  单个 Toast 项                                                      */
/* ------------------------------------------------------------------ */

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: () => void }) {
  useEffect(() => {
    // 对齐原型 app.js:113 —— danger(error)/warning 5s，success/info 3s
    const timer = setTimeout(onRemove, toast.type === 'error' || toast.type === 'warning' ? 5000 : 3000)
    return () => clearTimeout(timer)
  }, [toast.id, toast.type, onRemove])

  return (
    <div
      className={cn(
        'flex items-start gap-3 bg-[#232733] border rounded-lg shadow-xl px-4 py-3 min-w-[300px] max-w-[420px]',
        'animate-in slide-in-from-right-full fade-in duration-300',
        borderMap[toast.type],
      )}
    >
      {/* 图标 */}
      <span
        className={cn(
          'mt-0.5 size-5 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0',
          colorMap[toast.type],
        )}
      >
        {iconMap[toast.type]}
      </span>

      {/* 消息 + 副标题 */}
      <div className="flex-1">
        <p className="text-sm text-[#f1f5f9] leading-relaxed">{toast.message}</p>
        {toast.sub && <p className="text-xs text-[#94a3b8] mt-0.5 leading-relaxed">{toast.sub}</p>}
      </div>

      {/* 关闭 */}
      <button
        onClick={onRemove}
        className="text-[#64748b] hover:text-[#f1f5f9] text-sm leading-none mt-0.5 transition-colors"
        aria-label="关闭"
      >
        ×
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Provider                                                           */
/* ------------------------------------------------------------------ */

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const toast = useCallback((type: ToastType, message: string, sub?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev, { id, type, message, sub }])
  }, [])

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // 注册全局 toast（供 api-client 等非组件环境使用）
  useEffect(() => {
    setGlobalToast(toast)
  }, [toast])

  return (
    <ToastContext.Provider value={{ toast, toasts, remove }}>
      {children}

      {/* Toast 堆叠容器：右上角 */}
      <div
        className="fixed top-4 right-4 z-[1300] flex flex-col gap-2 pointer-events-none"
        aria-live="polite"
        aria-label="通知"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={() => remove(t.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
