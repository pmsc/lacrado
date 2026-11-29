import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { getPublicCatalog, type PublicPackage } from '@/features/marketing/catalog'
import { pageMetadata } from '@/features/marketing/metadata'
import { PackageCards } from '@/features/marketing/packages'
import { PageIntro, Section } from '@/features/marketing/ui'
import { routing } from '@/i18n/routing'
import { pickLocalized } from '@/lib/i18n/localized'

type Props = PageProps<'/[locale]/pacotes'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'site.packages' })
  return pageMetadata(locale, '/pacotes', { title: t('title'), description: t('intro') })
}

const ROWS = [
  'theme_level',
  'section_level',
  'max_locales',
  'custom_rsvp',
  'multiple_forms',
  'excel_export',
  'admin_edit',
  'stats',
  'pdf_export',
  'email_notifications',
  'daily_digest',
  'multiple_hosts',
  'countdown',
  'calendar',
  'seal_animation',
  'custom_domain',
] as const

export default async function PackagesPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, { packages }, messages] = await Promise.all([
    getTranslations('site.packages'),
    getPublicCatalog(),
    getMessages(),
  ])
  const extras = (messages.site as { packages: { extras: string[] } }).packages.extras

  const cell = (pkg: PublicPackage, row: (typeof ROWS)[number]) => {
    const value = pkg.features[row]
    if (row === 'theme_level') return t(`values.${value as 'single' | 'all' | 'custom'}`)
    if (row === 'section_level') {
      return t(
        value === 'essential'
          ? 'values.essential'
          : value === 'all'
            ? 'values.allSections'
            : 'values.customSections',
      )
    }
    if (row === 'max_locales') return value === null ? t('values.unlimited') : String(value)
    return value ? t('yes') : t('no')
  }

  return (
    <main>
      <PageIntro title={t('title')} intro={t('intro')} />
      <Section>
        <p
          role="note"
          className="mb-8 rounded-md border border-dashed border-primary p-4 text-sm font-medium"
        >
          {t('priceNote')}
        </p>
        <PackageCards packages={packages} locale={locale} headingLevel={2} />
      </Section>
      <Section id="comparacao" title={t('compareTitle')}>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">{t('compareTitle')}</caption>
            <thead className="bg-muted/60">
              <tr>
                <th scope="col" className="px-4 py-3">
                  {t('feature')}
                </th>
                {packages.map((p) => (
                  <th key={p.slug} scope="col" className="px-4 py-3 font-serif text-lg">
                    {pickLocalized(p.name, locale)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row} className="border-t">
                  <th scope="row" className="px-4 py-3 font-medium">
                    {t(`rows.${row}`)}
                  </th>
                  {packages.map((p) => (
                    <td key={p.slug} className="px-4 py-3">
                      {cell(p, row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section id="extras" title={t('extrasTitle')} subtitle={t('extrasNote')}>
        <ul className="flex flex-wrap gap-3">
          {extras.map((extra) => (
            <li key={extra} className="rounded-full border bg-card px-4 py-2 text-sm">
              {extra}
            </li>
          ))}
        </ul>
      </Section>
    </main>
  )
}
