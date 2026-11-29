import type { Metadata } from 'next'
import { hasLocale } from 'next-intl'
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { Button } from '@/components/ui/button'
import { pageMetadata } from '@/features/marketing/metadata'
import { PageIntro, Section } from '@/features/marketing/ui'
import { Link } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

type Props = PageProps<'/[locale]/como-funciona'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) return {}
  const t = await getTranslations({ locale, namespace: 'site.how' })
  return pageMetadata(locale, '/como-funciona', { title: t('title'), description: t('intro') })
}

const STEPS = ['1', '2', '3', '4', '5', '6'] as const

export default async function HowPage({ params }: Props) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const [t, messages] = await Promise.all([getTranslations('site'), getMessages()])
  const need = (messages.site as { how: { need: string[] } }).how.need

  return (
    <main>
      <PageIntro title={t('how.title')} intro={t('how.intro')} />
      <Section id="passos" title={t('how.stepsTitle')}>
        <ol className="relative grid gap-6 border-l-2 border-primary/30 pl-8">
          {STEPS.map((step) => (
            <li key={step} className="relative">
              <span className="absolute top-0 -left-[2.6rem] grid size-8 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {step}
              </span>
              <h3 className="font-serif text-2xl font-semibold">{t(`how.steps.${step}.title`)}</h3>
              <p className="mt-1 max-w-2xl text-muted-foreground">{t(`how.steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="precisamos" title={t('how.needTitle')}>
        <ul className="grid max-w-2xl gap-3">
          {need.map((item) => (
            <li key={item} className="flex gap-3 rounded-lg border bg-card p-4">
              <span aria-hidden="true" className="text-primary">
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      </Section>
      <Section id="depois" title={t('how.afterTitle')}>
        <p className="max-w-2xl text-lg text-muted-foreground">{t('how.afterBody')}</p>
        <Button asChild size="lg" className="mt-8 rounded-full px-7">
          <Link href="/contacto">{t('nav.cta')}</Link>
        </Button>
      </Section>
    </main>
  )
}
