import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import '@/styles/invite.css'

/** Convites nunca aparecem nos motores de busca. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/**
 * Uma root layout com parâmetro dinâmico exige pelo menos um valor no build.
 * Na Fase 2 passa a devolver os slugs dos convites de demonstração/publicados; qualquer
 * outro slug é servido a partir da "app shell" e gerado na primeira visita.
 */
export function generateStaticParams() {
  return [{ slug: 'exemplo' }]
}

export default function SiteLayout({ children }: LayoutProps<'/sites/[slug]'>) {
  // Fase 2: a língua passa a vir do evento (events.locales).
  setRequestLocale('pt')

  return (
    <html lang="pt-PT" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  )
}
