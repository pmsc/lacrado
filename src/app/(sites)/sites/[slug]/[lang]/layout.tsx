import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'

import { bcp47 } from '@/features/invite/format'
import { uiLocale } from '@/features/invite/context'
import { clientEnv } from '@/lib/env/client'
import { isValidSlug } from '@/lib/reserved-slugs'

import '@/styles/invite.css'

/** Convites nunca aparecem nos motores de busca. */
export const metadata: Metadata = {
  metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
  robots: { index: false, follow: false },
}

/** Línguas que um convite pode ter no caminho (`/en`); sem língua = `pt` (ver lib/hosts.ts). */
const SITE_LOCALES = ['pt', 'en']

/**
 * Root layout dos convites (`/sites/<slug>/<língua>`, por trás do proxy).
 * Com Cache Components cada parâmetro precisa de um valor no build: `exemplo` não
 * existe na BD; os convites reais são gerados na primeira visita e ficam em cache.
 */
export function generateStaticParams() {
  return [{ slug: 'exemplo', lang: 'pt' }]
}

export default async function SiteLayout({
  children,
  params,
}: LayoutProps<'/sites/[slug]/[lang]'>) {
  const { slug, lang } = await params
  if (!SITE_LOCALES.includes(lang) || !isValidSlug(slug)) notFound()
  setRequestLocale(uiLocale(lang))

  return (
    <html lang={bcp47(lang)} className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  )
}
