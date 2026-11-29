import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/** Imagens carregadas no Studio (Supabase Storage, bucket público `event-media`). */
function supabaseImages(): NonNullable<NextConfig['images']>['remotePatterns'] {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const patterns: NonNullable<NonNullable<NextConfig['images']>['remotePatterns']> = [
    { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
  ]
  if (url) {
    try {
      const { protocol, hostname, port } = new URL(url)
      patterns.push({
        protocol: protocol.replace(':', '') as 'http' | 'https',
        hostname,
        port,
        pathname: '/storage/v1/object/public/**',
      })
    } catch {}
  }
  return patterns
}

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: { remotePatterns: supabaseImages() },
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Há várias root layouts (marketing, Studio, convites): o 404 global vive em
    // app/global-not-found.tsx.
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default withNextIntl(nextConfig)
