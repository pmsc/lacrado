import { createHash } from 'node:crypto'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { privacyHref, rsvpLabels } from '@/features/blocks/components/form'
import { eventHeadline } from '@/features/blocks/headline'
import { Section } from '@/features/blocks/ui'
import { getVisibleEvent } from '@/features/events/resolve'
import { fieldSchemaSchema } from '@/features/forms/schema'
import { answerableFields } from '@/features/forms/submission'
import { BrandShell } from '@/features/invite/brand-shell'
import { buildBlockContext, effectiveLocale, uiLocale } from '@/features/invite/context'
import { RsvpForm } from '@/features/invite/rsvp-form'
import { ThemedShell } from '@/features/invite/view'
import { turnstileSiteKey } from '@/lib/anti-spam'
import { createAdminClient } from '@/lib/supabase/admin'

type Props = PageProps<'/sites/[slug]/[lang]/resposta/[token]'>

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Página do link mágico: o convidado altera a sua resposta (até ao prazo). */
export default function EditResponsePage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <EditResponse params={params} />
    </Suspense>
  )
}

async function EditResponse({ params }: Pick<Props, 'params'>) {
  const { slug, lang, token } = await params
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) notFound()

  const hash = createHash('sha256').update(token).digest('hex')
  const [{ data: found }, event] = await Promise.all([
    createAdminClient().rpc('get_submission_by_token', { p_token_hash: hash }),
    getVisibleEvent(slug),
  ])
  const submission = found as {
    slug: string
    form_key: string
    data: Record<string, unknown>
    editable: boolean
  } | null

  const t = await getTranslations({ locale: uiLocale(lang), namespace: 'invite.rsvp' })
  if (!event || !submission || submission.slug !== slug) {
    return (
      <BrandShell>
        <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-4 px-6 text-center">
          <h1 className="font-heading text-4xl">{t('editTitle')}</h1>
          <p className="text-muted">{t('editNotFound')}</p>
        </main>
      </BrandShell>
    )
  }

  const locale = effectiveLocale(event, lang) ?? event.default_locale
  const ctx = await buildBlockContext(event, locale)
  const form = event.forms.find((f) => f.key === submission.form_key)
  const schema = fieldSchemaSchema.safeParse(form?.schema)
  if (!form || !schema.success) notFound()

  return (
    <ThemedShell ctx={ctx}>
      <main id="conteudo">
        <Section id="resposta" title={t('editTitle')}>
          <p className="font-heading -mt-4 mb-8 text-2xl text-muted">{eventHeadline(ctx)}</p>
          <div className="card mx-auto max-w-md p-6 sm:p-8">
            {submission.editable ? (
              <RsvpForm
                mode="edit"
                slug={slug}
                formKey={form.key}
                locale={locale}
                token={token}
                fields={answerableFields(schema.data)}
                initial={submission.data}
                labels={await rsvpLabels(locale)}
                privacyHref={privacyHref(locale)}
                turnstileSiteKey={turnstileSiteKey()}
              />
            ) : (
              <p className="text-muted">{t('editClosed')}</p>
            )}
          </div>
          <p className="mt-8">
            <a href="./.." className="link">
              {t('backToInvite')}
            </a>
          </p>
        </Section>
      </main>
    </ThemedShell>
  )
}
