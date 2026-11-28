import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { AppDocument } from '@/components/app-document'

export const metadata: Metadata = {
  title: 'Entrar · Lacrado',
  robots: { index: false, follow: false },
}

export default function AuthLayout({ children }: LayoutProps<'/auth'>) {
  setRequestLocale('pt')
  return <AppDocument lang="pt-PT">{children}</AppDocument>
}
