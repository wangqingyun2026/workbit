'use client'

/**
 * 统一 API 客户端 —— fetch 封装 + 全局错误处理。
 *
 * 约定：
 * - 后端返回 `{ code: number, data: T, message: string }`
 * - code === 0 表示成功，否则失败
 * - 网络异常 / HTTP 非 2xx 自动 toast
 *
 * 用法：
 *   const { data } = await api.get<Task>('/api/v1/tasks/123')
 *   await api.post('/api/v1/tasks/123/submit', { actualHours: 8 })
 */

import type { ToastType } from '@/components/ui/toast'

/* ------------------------------------------------------------------ */
/*  类型                                                               */
/* ------------------------------------------------------------------ */

export interface ApiEnvelope<T = unknown> {
  code: number
  data: T
  message: string
}

export interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

type ToastFn = (type: ToastType, message: string) => void

/* ------------------------------------------------------------------ */
/*  配置                                                               */
/* ------------------------------------------------------------------ */

let _toast: ToastFn | null = null

/** 注册全局 toast 函数（在 ToastProvider mount 时调用一次） */
export function setGlobalToast(fn: ToastFn) {
  _toast = fn
}

function toast(type: ToastType, message: string) {
  _toast?.(type, message)
}

/* ------------------------------------------------------------------ */
/*  核心请求                                                           */
/* ------------------------------------------------------------------ */

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  /** 是否静默处理错误（不 toast） */
  silent?: boolean
  /** 自定义错误消息（替换后端返回的 message） */
  errorMessage?: string
}

async function request<T = unknown>(
  url: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { body, headers: customHeaders, silent, errorMessage, ...rest } = options

  const headers: Record<string, string> = {}
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
  }
  Object.assign(headers, customHeaders)

  let res: Response
  try {
    res = await fetch(url, {
      ...rest,
      headers,
      body:
        body instanceof FormData
          ? body
          : body !== undefined
            ? JSON.stringify(body)
            : undefined,
    })
  } catch {
    const msg = errorMessage || '网络异常，请检查连接'
    if (!silent) toast('error', msg)
    // 兼容 409 乐观锁场景
    throw { code: 0, data: null as T, message: msg, __network: true }
  }

  // HTTP 状态码错误
  if (!res.ok) {
    const status = res.status
    let msg = ''

    // 尝试解析 JSON body
    try {
      const json: ApiEnvelope<T> = await res.json()
      msg = json.message || `请求失败 (${status})`
      if (!silent) toast('error', errorMessage || msg)
      // 409 乐观锁 → 抛出带完整信息的对象
      if (status === 409) {
        throw { ...json, __conflict: true }
      }
      return { code: -1, data: null as T, message: msg }
    } catch (e: unknown) {
      // 如果已经是抛出的 409，继续抛
      const caught = e as { code?: number; __conflict?: boolean; __network?: boolean }
      if (caught?.code !== undefined) throw e
      msg = `请求失败 (${status})`
      if (!silent) toast('error', errorMessage || msg)
    }

    return { code: -1, data: null as T, message: msg }
  }

  // 成功响应
  try {
    const json: ApiEnvelope<T> = await res.json()
    if (json.code !== 0 && !silent) {
      toast('error', errorMessage || json.message || '操作失败')
    }
    return json
  } catch {
    const msg = '响应解析失败'
    if (!silent) toast('error', msg)
    return { code: -1, data: null as T, message: msg }
  }
}

/* ------------------------------------------------------------------ */
/*  便捷方法                                                           */
/* ------------------------------------------------------------------ */

export const api = {
  get<T = unknown>(url: string, opts?: RequestOptions) {
    return request<T>(url, { ...opts, method: 'GET' })
  },

  post<T = unknown>(url: string, body?: unknown, opts?: RequestOptions) {
    return request<T>(url, { ...opts, method: 'POST', body })
  },

  patch<T = unknown>(url: string, body?: unknown, opts?: RequestOptions) {
    return request<T>(url, { ...opts, method: 'PATCH', body })
  },

  delete<T = unknown>(url: string, opts?: RequestOptions) {
    return request<T>(url, { ...opts, method: 'DELETE' })
  },
}

/**
 * 判断 api 调用是否成功（code === 0）
 */
export function isOk(env: ApiEnvelope): boolean {
  return env.code === 0
}

/**
 * 判断是否因乐观锁冲突（HTTP 409）
 */
export function isConflict(err: unknown): boolean {
  return (err as { __conflict?: boolean })?.__conflict === true
}

/**
 * 判断是否网络错误
 */
export function isNetworkError(err: unknown): boolean {
  return (err as { __network?: boolean })?.__network === true
}
