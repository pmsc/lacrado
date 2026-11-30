import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { LegalPage } from '@/features/marketing/legal-page'
import { pageMetadata } from '@/features/marketing/metadata'
import { routing } from '@/i18n/routing'

type Props = PageProps<'/[locale]/privacidade'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'privacy' })
  return pageMetadata(locale, '/privacidade', { title: t('title') })
}

/** Política de privacidade — PLACEHOLDER (texto legal definitivo a rever por um jurista). */
export default async function PrivacyPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations('privacy')
  return (
    <LegalPage
      title={t('title')}
      placeholder={t('placeholder')}
      paragraphs={(['intro', 'who', 'what', 'why', 'how', 'rights'] as const).map((k) => t(k))}
    />
  )
}
