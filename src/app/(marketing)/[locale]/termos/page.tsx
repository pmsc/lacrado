import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { LegalPage } from '@/features/marketing/legal-page'
import { pageMetadata } from '@/features/marketing/metadata'
import { routing } from '@/i18n/routing'

type Props = PageProps<'/[locale]/termos'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'site.legal' })
  return pageMetadata(locale, '/termos', { title: t('termsTitle') })
}

/** PLACEHOLDER — texto legal definitivo a rever por um jurista (ver docs/TODO.md). */
export default async function Page({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, messages] = await Promise.all([getTranslations('site.legal'), getMessages()])
  const paragraphs = (messages.site as { legal: { terms: string[] } }).legal.terms
  return (
    <LegalPage title={t('termsTitle')} placeholder={t('placeholder')} paragraphs={paragraphs} />
  )
}
