'use client'

/**
 * ConfirmDialog —— 通用确认弹窗，替换全仓 `confirm()` / `alert()`（ui-1to1 计划 C6）。
 *
 * - danger 变体：红色确认按钮（归档/删除/取消项目等不可逆操作）
 * - confirmText：要求输入指定确认文字才允许提交（FR-PROJ-016 取消项目「确认取消」）
 */

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'danger'
  /** 要求输入的确认文字（如「确认取消」），不匹配则确认按钮不可用 */
  confirmText?: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = '确认',
  cancelLabel = '取消',
  variant = 'default',
  confirmText,
  loading,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState('')
  const confirmBlocked = !!confirmText && typed.trim() !== confirmText

  function handleCancel() {
    setTyped('')
    onCancel()
  }

  function handleConfirm() {
    if (confirmBlocked || loading) return
    setTyped('')
    onConfirm()
  }

  return (
    <Modal
      open={open}
      onClose={handleCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={handleCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'destructive' : 'default'}
            onClick={handleConfirm}
            disabled={confirmBlocked || loading}
          >
            {loading ? '处理中...' : confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
      {confirmText && (
        <div className="mt-4">
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            输入 <span className="font-semibold text-foreground">{confirmText}</span> 以确认
          </label>
          <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={confirmText} />
        </div>
      )}
    </Modal>
  )
}
