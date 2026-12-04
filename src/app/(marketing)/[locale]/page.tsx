import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { getPublicCatalog } from '@/features/marketing/catalog'
import { DemoGrid } from '@/features/marketing/demos'
import { pageMetadata } from '@/features/marketing/metadata'
import { PackageCards } from '@/features/marketing/packages'
import { PhoneInvite, SealedEnvelope, Section } from '@/features/marketing/ui'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'
import { clientEnv } from '@/lib/env/client'

export async function generateMetadata({ params }: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  return pageMetadata(locale, '/')
}

const STEPS = ['1', '2', '3'] as const
const FEATURES = ['mobile', 'rsvp', 'seal', 'languages', 'practical', 'private'] as const
const FAQ = ['1', '2', '3', '4', '5'] as const

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, { packages }] = await Promise.all([getTranslations('site.home'), getPublicCatalog()])
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'RSVP Studio',
    url: clientEnv.NEXT_PUBLIC_SITE_URL,
    logo: `${clientEnv.NEXT_PUBLIC_SITE_URL}/icon.svg`,
  }

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-7">
          <p className="text-sm tracking-[0.2em] text-muted-foreground uppercase">{t('eyebrow')}</p>
          <h1 className="font-serif text-5xl leading-[1.02] font-semibold sm:text-7xl">
            {t.rich('title', { em: (chunks) => <em className="text-primary">{chunks}</em> })}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{t('subtitle')}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/contacto">{t('ctaPrimary')}</Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-primary px-7 text-primary"
            >
              <Link href="/temas">{t('ctaSecondary')}</Link>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{t('trust')}</p>
        </div>
        <div className="relative flex justify-center lg:justify-end">
          <SealedEnvelope className="rotate-[-3deg]" />
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 sm:right-0 sm:left-auto sm:translate-x-0">
            <PhoneInvite
              names="Inês & Duarte"
              date={locale === 'pt' ? '18 de setembro de 2027' : '18 September 2027'}
              place="Sintra"
              cta={locale === 'pt' ? 'Confirmar presença' : 'RSVP'}
            />
          </div>
        </div>
      </section>

      <Section id="como" title={t('howTitle')} className="pt-24">
        <ol className="grid gap-6 sm:grid-cols-3">
          {STEPS.map((step) => (
            <li key={step} className="rounded-xl border bg-card p-6">
              <span className="font-serif text-5xl text-primary">{step}</span>
              <h3 className="mt-3 text-lg font-semibold">{t(`steps.${step}.title`)}</h3>
              <p className="mt-2 text-muted-foreground">{t(`steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="funcionalidades" title={t('featuresTitle')}>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f} className="border-t-2 border-primary pt-4">
              <h3 className="font-serif text-2xl font-semibold">{t(`features.${f}.title`)}</h3>
              <p className="mt-2 text-muted-foreground">{t(`features.${f}.body`)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="exemplos" title={t('demosTitle')} subtitle={t('demosSubtitle')}>
        <DemoGrid locale={locale} limit={4} />
        <p className="mt-6">
          <Link href="/temas" className="text-primary underline-offset-4 hover:underline">
            {t('ctaSecondary')} →
          </Link>
        </p>
      </Section>

      <Section id="pacotes" title={t('packagesTitle')} subtitle={t('packagesSubtitle')}>
        <PackageCards packages={packages} locale={locale} />
        <p className="mt-6">
          <Link href="/pacotes" className="text-primary underline-offset-4 hover:underline">
            {t('packagesLink')} →
          </Link>
        </p>
      </Section>

      <Section id="perguntas" title={t('faqTitle')}>
        <div className="grid max-w-3xl gap-3">
          {FAQ.map((q) => (
            <details key={q} className="group rounded-lg border bg-card p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                {t(`faq.${q}.q`)}
                <span
                  aria-hidden="true"
                  className="text-2xl text-primary transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-muted-foreground">{t(`faq.${q}.a`)}</p>
            </details>
          ))}
        </div>
      </Section>

      <section className="mx-auto mt-8 w-full max-w-6xl px-5">
        <div className="rounded-3xl bg-primary px-8 py-14 text-center text-primary-foreground">
          <h2 className="font-serif text-4xl font-semibold sm:text-5xl">{t('ctaTitle')}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg opacity-90">{t('ctaBody')}</p>
          <Button asChild size="lg" variant="secondary" className="mt-8 rounded-full px-8">
            <Link href="/contacto">{t('ctaPrimary')}</Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
