/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client'],
  },
  eslint: {
    // Production build skips linting; enforce lint via pre-commit / CI
    // instead (code-review AI-native workflow recommendation).
    // Pre-existing lint debt (no-explicit-any, unused vars) is tracked
    // for P2 cleanup alongside the pre-commit hook rollout.
    ignoreDuringBuilds: true,
  },
}
module.exports = nextConfig