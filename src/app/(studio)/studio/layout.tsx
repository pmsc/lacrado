import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { AppDocument } from '@/components/app-document'

export const metadata: Metadata = {
  title: { default: 'Studio · Lacrado', template: '%s · Studio Lacrado' },
  robots: { index: false, follow: false },
}

export default function StudioLayout({ children }: LayoutProps<'/studio'>) {
  // O Studio é só em PT-PT (todo o texto está em messages/*.json, pronto para EN).
  setRequestLocale('pt')
  return <AppDocument lang="pt-PT">{children}</AppDocument>
}
