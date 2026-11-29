import { Suspense } from 'react'
import { hasLocale } from 'next-intl'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { notFound } from 'next/navigation'

import { Wordmark } from '@/components/brand/seal'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { routing } from '@/i18n/routing'
import { Link } from '@/i18n/navigation'
import { ServiceStatusRow } from '@/components/marketing/service-status'
import { checkSupabase } from '@/lib/health/supabase'

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params
  if (!hasLocale(routing.locales, locale)) notFound()
  setRequestLocale(locale)
  const t = await getTranslations('home')
  const otherLocale = locale === 'pt' ? 'en' : 'pt'

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-24">
      <Wordmark size={44} />
      <div className="space-y-4">
        <p className="text-sm tracking-widest text-muted-foreground uppercase">{t('eyebrow')}</p>
        <h1 className="font-serif text-5xl font-semibold tracking-tight sm:text-6xl">
          {t('title')}
        </h1>
        <p className="text-lg text-muted-foreground">{t('subtitle')}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('status.label')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <ServiceStatusRow
                label={t('status.supabase')}
                state="checking"
                text={t('status.checking')}
              />
            }
          >
            <SupabaseStatus />
          </Suspense>
        </CardContent>
      </Card>

      <Link
        href="/"
        locale={otherLocale}
        className="self-start text-sm underline underline-offset-4"
      >
        {t('switchLocale')}
      </Link>
    </main>
  )
}

async function SupabaseStatus() {
  const [{ status }, t] = await Promise.all([checkSupabase(), getTranslations('home.status')])
  return (
    <ServiceStatusRow
      label={t('supabase')}
      state={status}
      text={status === 'ok' ? t('ok') : t('error')}
    />
  )
}
