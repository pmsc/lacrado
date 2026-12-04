import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'

import type { Locale } from '@/i18n/routing'
import { clientEnv } from '@/lib/env/client'

import { localizedPath } from './seo'

/** Metadados de uma página do site: título, descrição, canonical, hreflang e OG. */
export async function pageMetadata(
  locale: Locale,
  path: string,
  { title, description }: { title?: string; description?: string } = {},
): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'meta' })
  const fullTitle = title ? `${title} · RSVP Studio` : t('title')
  const desc = description ?? t('description')
  const image = `${clientEnv.NEXT_PUBLIC_SITE_URL}/api/og/site?lang=${locale}`
  return {
    title: fullTitle,
    description: desc,
    alternates: {
      canonical: localizedPath(path, locale),
      languages: {
        'pt-PT': localizedPath(path, 'pt'),
        en: localizedPath(path, 'en'),
        'x-default': localizedPath(path, 'pt'),
      },
    },
    openGraph: {
      type: 'website',
      siteName: t('siteName'),
      title: fullTitle,
      description: desc,
      url: localizedPath(path, locale),
      locale: locale === 'pt' ? 'pt_PT' : 'en_GB',
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description: desc, images: [image] },
  }
}
