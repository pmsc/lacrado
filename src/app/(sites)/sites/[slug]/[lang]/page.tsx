import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { eventHeadline, mainLocation } from '@/features/blocks/headline'
import { getPublicEvent } from '@/features/events/public'
import { buildBlockContext, effectiveLocale, uiLocale } from '@/features/invite/context'
import { bcp47, formatShortDate } from '@/features/invite/format'
import { BrandShell } from '@/features/invite/brand-shell'
import { InviteView, LockedInvite, passwordLabels } from '@/features/invite/view'
import { PasswordForm } from '@/features/invite/password-form'
import { clientEnv } from '@/lib/env/client'

type Props = PageProps<'/sites/[slug]/[lang]'>

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lang } = await params
  const event = await getPublicEvent(slug)
  if (!event) return {}
  const image = {
    url: `${clientEnv.NEXT_PUBLIC_SITE_URL}/api/og/${slug}?lang=${lang}`,
    width: 1200,
    height: 630,
  }
  if (event.locked) {
    const t = await getTranslations({ locale: uiLocale(lang), namespace: 'invite.password' })
    return { title: t('title'), openGraph: { title: t('title'), images: [image] } }
  }
  const locale = effectiveLocale(event, lang)
  if (!locale) return {}
  const ctx = await buildBlockContext(event, locale)
  const title = eventHeadline(ctx)
  const place = mainLocation(ctx)
  const description = [
    event.starts_at ? formatShortDate(event.starts_at, locale, event.timezone) : null,
    place?.name ?? place?.address,
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    title,
    description,
    openGraph: {
      type: 'website',
      title,
      description,
      locale: bcp47(locale).replace('-', '_'),
      images: [image],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
  }
}

export default function SitePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <Invite params={params} />
    </Suspense>
  )
}

async function Invite({ params }: Pick<Props, 'params'>) {
  const { slug, lang } = await params
  const event = await getPublicEvent(slug)
  if (!event) notFound()
  if (event.locked) {
    const labels = await passwordLabels(lang)
    return (
      <Suspense
        fallback={
          <BrandShell>
            <PasswordForm slug={slug} labels={labels} placeholder />
          </BrandShell>
        }
      >
        <LockedInvite slug={slug} lang={lang} />
      </Suspense>
    )
  }
  return <InviteView event={event} lang={lang} />
}
