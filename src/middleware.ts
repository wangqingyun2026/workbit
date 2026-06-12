import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        const pathname = req.nextUrl.pathname
        if (pathname.startsWith('/api/v1/auth/login') || pathname.startsWith('/login')) return true
        if (pathname.startsWith('/api/v1/health') || pathname.startsWith('/api/v1/ready')) return true
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ['/api/v1/:path*', '/dashboard/:path*', '/org/:path*', '/projects/:path*', '/tasks/:path*', '/calendar/:path*', '/analytics/:path*', '/notifications/:path*', '/settings/:path*', '/logs/:path*', '/profile/:path*'],
}
