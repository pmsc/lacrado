import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import type { ReactNode } from 'react'

import { AppDocument } from '@/components/app-document'

export const metadata: Metadata = {
  title: { default: 'Painel · RSVP Studio', template: '%s · RSVP Studio' },
  robots: { index: false, follow: false },
}

export default function StudioLayout({ children }: { children: ReactNode }) {
  // O Studio é só em PT-PT (todo o texto está em messages/*.json, pronto para EN).
  setRequestLocale('pt')
  return <AppDocument lang="pt-PT">{children}</AppDocument>
}
