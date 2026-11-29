import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { Wordmark } from '@/components/brand/seal'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/privacidade'>): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'privacy' })
  return { title: `${t('title')} · Lacrado` }
}

/** Política de privacidade — PLACEHOLDER (texto legal definitivo na Fase 5). */
export default async function PrivacyPage({ params }: PageProps<'/[locale]/privacidade'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations('privacy')

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 space-y-6 px-6 py-16">
      <Wordmark />
      <h1 className="font-serif text-5xl font-semibold">{t('title')}</h1>
      <p
        role="note"
        className="rounded-md border border-dashed border-primary p-4 text-sm font-semibold"
      >
        {t('placeholder')}
      </p>
      {(['intro', 'who', 'what', 'why', 'how', 'rights'] as const).map((k) => (
        <p key={k} className="leading-relaxed">
          {t(k)}
        </p>
      ))}
      <Link href="/" className="inline-block text-sm underline underline-offset-4">
        {t('back')}
      </Link>
    </main>
  )
}
