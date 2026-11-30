import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { getPublicCatalog } from '@/features/marketing/catalog'
import { LeadForm } from '@/features/marketing/lead-form'
import { pageMetadata } from '@/features/marketing/metadata'
import { PageIntro } from '@/features/marketing/ui'
import { routing } from '@/i18n/routing'
import { turnstileSiteKey } from '@/lib/anti-spam'
import { pickLocalized } from '@/lib/i18n/localized'

type Props = PageProps<'/[locale]/contacto'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'site.contact' })
  return pageMetadata(locale, '/contacto', { title: t('title'), description: t('intro') })
}

export default async function ContactPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, { eventTypes, packages }] = await Promise.all([
    getTranslations('site.contact'),
    getPublicCatalog(),
  ])
  return (
    <main>
      <PageIntro title={t('title')} intro={t('intro')} />
      <div className="mx-auto w-full max-w-3xl px-5 py-8">
        <LeadForm
          locale={locale}
          eventTypes={eventTypes.map((ty) => ({
            slug: ty.slug,
            name: pickLocalized(ty.name, locale),
          }))}
          packages={packages.map((p) => ({ slug: p.slug, name: pickLocalized(p.name, locale) }))}
          turnstileSiteKey={turnstileSiteKey()}
        />
      </div>
    </main>
  )
}
