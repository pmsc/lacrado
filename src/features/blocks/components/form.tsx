import { getTranslations } from 'next-intl/server'

import { fieldSchemaSchema } from '@/features/forms/schema'
import { answerableFields } from '@/features/forms/submission'
import { uiLocale } from '@/features/invite/context'
import { formatShortDate } from '@/features/invite/format'
import { RsvpForm, type RsvpLabels } from '@/features/invite/rsvp-form'
import { turnstileSiteKey } from '@/lib/anti-spam'
import { clientEnv } from '@/lib/env/client'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { Section } from '../ui'

const LABEL_KEYS = [
  'submit',
  'submitting',
  'save',
  'saving',
  'required',
  'invalid',
  'optional',
  'consent',
  'privacy',
  'successTitle',
  'successBody',
  'editLink',
  'copyLink',
  'linkCopied',
  'editSaved',
  'notOpen',
  'closed',
  'full',
  'consentRequired',
  'fixErrors',
  'spam',
  'rateLimited',
  'captcha',
  'unknown',
  'alreadyAnswered',
  'tooMany',
] as const satisfies readonly (keyof RsvpLabels)[]

export async function rsvpLabels(locale: string): Promise<RsvpLabels> {
  const t = await getTranslations({ locale: uiLocale(locale), namespace: 'invite.rsvp' })
  return Object.fromEntries(LABEL_KEYS.map((k) => [k, t(k)])) as RsvpLabels
}

export function privacyHref(locale: string) {
  return `${clientEnv.NEXT_PUBLIC_SITE_URL}${uiLocale(locale) === 'pt' ? '' : '/en'}/privacidade`
}

/** Formulário (RSVP, inscrição…) com os campos definidos no Studio. */
export async function FormBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'form'>>) {
  const { event, t, text, locale } = ctx
  const form = event.forms.find((f) => f.key === props.form_key)
  const schema = fieldSchemaSchema.safeParse(form?.schema)
  if (!form || !schema.success) return null
  const title = text(props.title) || text(form.title) || t('form.title')

  return (
    <Section id={id} title={title} ornament={ctx.tokens.ornament}>
      <div className="card mx-auto max-w-md p-6 sm:p-8">
        {form.closes_at ? (
          <p className="font-heading mb-6 text-2xl">
            {t('form.deadline', { date: formatShortDate(form.closes_at, locale, event.timezone) })}
          </p>
        ) : null}
        {event.status === 'closed' ? (
          <p className="text-muted">{t('form.closed')}</p>
        ) : (
          <RsvpForm
            mode="new"
            slug={event.slug}
            formKey={form.key}
            locale={locale}
            fields={answerableFields(schema.data)}
            labels={await rsvpLabels(locale)}
            privacyHref={privacyHref(locale)}
            turnstileSiteKey={turnstileSiteKey()}
            opensAt={form.opens_at}
            closesAt={form.closes_at}
          />
        )}
      </div>
    </Section>
  )
}
