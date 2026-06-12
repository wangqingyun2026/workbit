import { NextResponse } from 'next/server'

interface ApiResponse<T = unknown> {
  code: number
  data: T | null
  message: string
}

interface PaginatedData<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export function success<T>(data: T, message = 'ok'): NextResponse<ApiResponse<T>> {
  return NextResponse.json({ code: 0, data, message })
}

export function paginated<T>(list: T[], total: number, page: number, pageSize: number): NextResponse<ApiResponse<PaginatedData<T>>> {
  return NextResponse.json({ code: 0, data: { list, total, page, pageSize }, message: 'ok' })
}

export function error(code: number, message: string, status = 400): NextResponse<ApiResponse<null>> {
  return NextResponse.json({ code, data: null, message }, { status })
}

export function badRequest(message: string): NextResponse<ApiResponse<null>> {
  return error(40001, message, 400)
}

export function unauthorized(message = 'Unauthorized'): NextResponse<ApiResponse<null>> {
  return error(40101, message, 401)
}

export function forbidden(message = 'Forbidden'): NextResponse<ApiResponse<null>> {
  return error(40301, message, 403)
}

export function notFound(message = 'Not found'): NextResponse<ApiResponse<null>> {
  return error(40401, message, 404)
}

export function conflict(message: string): NextResponse<ApiResponse<null>> {
  return error(40901, message, 409)
}
