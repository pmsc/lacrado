import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { AppDocument } from '@/components/app-document'

export const metadata: Metadata = {
  title: 'Área do anfitrião · RSVP Studio',
  robots: { index: false, follow: false },
}

/** Ver nota em (sites)/sites/[slug]/layout.tsx: root layout com parâmetro dinâmico. */
export function generateStaticParams() {
  return [{ slug: 'exemplo' }]
}

export default function AdminLayout({ children }: LayoutProps<'/sites/[slug]/admin'>) {
  // Fase 3: escolher a língua (PT/EN) a partir do perfil do anfitrião.
  setRequestLocale('pt')
  return <AppDocument lang="pt-PT">{children}</AppDocument>
}
