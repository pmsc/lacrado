import type { Metadata } from 'next'
import { setRequestLocale } from 'next-intl/server'

import { bcp47 } from '@/features/invite/format'
import { uiLocale } from '@/features/invite/context'

import '@/styles/invite.css'

export const metadata: Metadata = {
  title: 'Pré-visualização · Studio Lacrado',
  robots: { index: false, follow: false },
}

/** Root layout da pré-visualização (CSS dos convites, não o do backoffice). */
export function generateStaticParams() {
  return [{ id: '00000000-0000-0000-0000-000000000000', lang: 'pt' }]
}

export default async function PreviewLayout({
  children,
  params,
}: LayoutProps<'/studio/pre-visualizar/[id]/[lang]'>) {
  const { lang } = await params
  setRequestLocale(uiLocale(lang))
  return (
    <html lang={bcp47(lang)} className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  )
}
