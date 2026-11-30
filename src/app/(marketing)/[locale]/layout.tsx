import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { hasLocale, NextIntlClientProvider } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'

import { SiteFooter } from '@/features/marketing/footer'
import { SiteHeader } from '@/features/marketing/header'
import { htmlLang, routing } from '@/i18n/routing'
import { brandFontVariables } from '@/lib/brand-fonts'
import { clientEnv } from '@/lib/env/client'

import '../../globals.css'

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'meta' })
  return {
    metadataBase: new URL(clientEnv.NEXT_PUBLIC_SITE_URL),
    title: t('title'),
    description: t('description'),
    robots: { index: true, follow: true },
  }
}

export default async function MarketingLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations({ locale, namespace: 'invite.hero' })

  return (
    <html lang={htmlLang[locale]} className={`${brandFontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextIntlClientProvider>
          <a
            href="#conteudo"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-card focus:px-4 focus:py-2"
          >
            {t('skip')}
          </a>
          <SiteHeader />
          <div id="conteudo" className="flex flex-1 flex-col">
            {children}
          </div>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
