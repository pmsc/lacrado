import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { getPublicCatalog } from '@/features/marketing/catalog'
import { DemoGrid } from '@/features/marketing/demos'
import { pageMetadata } from '@/features/marketing/metadata'
import { PageIntro, Section } from '@/features/marketing/ui'
import { routing } from '@/i18n/routing'
import { pickLocalized } from '@/lib/i18n/localized'

type Props = PageProps<'/[locale]/temas'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'site.themes' })
  return pageMetadata(locale, '/temas', { title: t('title'), description: t('intro') })
}

export default async function ThemesPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, { themeGroups }] = await Promise.all([
    getTranslations('site.themes'),
    getPublicCatalog(),
  ])

  return (
    <main>
      <PageIntro title={t('title')} intro={t('intro')} />
      <Section id="demos" title={t('demosTitle')}>
        <DemoGrid locale={locale} />
      </Section>
      <Section id="tipos" title={t('typesTitle')}>
        <div className="grid gap-10">
          {themeGroups.map((group) => (
            <div key={group.slug}>
              <h3 className="font-serif text-3xl font-semibold">
                {pickLocalized(group.name, locale)}
              </h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {group.themes.map((theme) => {
                  const c = theme.tokens.colors
                  return (
                    <li
                      key={theme.slug}
                      className="rounded-xl border p-5"
                      style={{ background: c.background, color: c.text }}
                      data-testid="theme-card"
                    >
                      <p className="text-2xl">{pickLocalized(theme.name, locale)}</p>
                      <p className="mt-1 text-sm" style={{ color: c.muted }}>
                        {t('fonts', {
                          heading: theme.tokens.fonts.heading,
                          body: theme.tokens.fonts.body,
                        })}
                      </p>
                      <span aria-hidden="true" className="mt-4 flex gap-1.5">
                        {[c.primary, c.accent, c.surface].map((color, i) => (
                          <span
                            key={i}
                            className="size-5 rounded-full border"
                            style={{ background: color }}
                          />
                        ))}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-muted-foreground">{t('custom')}</p>
      </Section>
    </main>
  )
}
