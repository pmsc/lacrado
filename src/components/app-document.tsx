import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'

import '@/app/globals.css'
import { brandFontVariables } from '@/lib/brand-fonts'

/**
 * Documento HTML das superfícies "de aplicação" (login, Studio, admin do cliente):
 * CSS do backoffice (shadcn) com as cores e fontes da marca. Os convites não usam isto.
 */
export function AppDocument({ lang, children }: { lang: string; children: ReactNode }) {
  return (
    <html lang={lang} className={`${brandFontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  )
}
