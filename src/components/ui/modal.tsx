'use client'

/**
 * Modal —— 受控模态基座（对齐原型 app.js openModal/closeModal 契约）。
 *
 * 行为契约（app.js:147-165）：
 * - overlay 点击关闭
 * - Esc 关闭
 * - 打开时聚焦首个 input/textarea
 * 语义色用 shadcn token（design-spec §2），不写裸色。
 *
 * GateDialog / ConfirmDialog / MemberPicker 等在此之上组合；
 * 待 shadcn dialog 原语生成后（ui-1to1 计划 C1），迁移仅需替换本文件实现、外层 API 不变。
 */

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  /** 尺寸：sm 400px / md 480px / lg 640px */
  size?: 'sm' | 'md' | 'lg'
  children: ReactNode
  footer?: ReactNode
  className?: string
}

const sizeMap = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
} as const

export function Modal({ open, onClose, title, size = 'md', children, footer, className }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Esc 关闭（app.js:159）
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  // 打开时聚焦首个输入控件（app.js:147）
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>('input, textarea, select')?.focus()
    }, 100)
    return () => clearTimeout(t)
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        className={cn(
          'relative bg-popover text-popover-foreground border border-border rounded-xl shadow-2xl w-full mx-4 p-6',
          sizeMap[size],
          className,
        )}
      >
        {title && <h3 className="text-lg font-semibold mb-4">{title}</h3>}
        {children}
        {footer && <div className="flex justify-end gap-3 mt-6">{footer}</div>}
      </div>
    </div>
  )
}
