import type { MetadataRoute } from 'next'

import { sitemapEntries } from '@/features/marketing/seo'
import { clientEnv } from '@/lib/env/client'

/** Sitemap do site de marketing (os convites nunca entram). */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(clientEnv.NEXT_PUBLIC_SITE_URL)
}
