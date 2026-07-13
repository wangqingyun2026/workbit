/**
 * Toast 组件 — 对外导出入口。
 *
 * 四种样式变体：success / error / warning / info
 * 右上角堆叠，自动消失（success/warning/info 3s，error 5s）
 *
 * 使用方式：
 *   const { toast } = useToast()
 *   toast('success', '操作成功')
 *   toast('error', '操作失败')
 */

export type { ToastType } from './toast-provider'
export { ToastProvider, useToastContext } from './toast-provider'

import { useToastContext } from './toast-provider'

/**
 * useToast hook —— 便捷包装，仅暴露 toast 函数
 */
export function useToast() {
  const { toast } = useToastContext()
  return { toast }
}
