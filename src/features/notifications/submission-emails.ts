import 'server-only'

import { getTranslations } from 'next-intl/server'

import type { BlockContext } from '@/features/blocks/context'
import { eventHeadline } from '@/features/blocks/headline'
import { formatAnswer } from '@/features/forms/format'
import type { FieldSchema } from '@/features/forms/schema'
import { answerableFields } from '@/features/forms/submission'
import { uiLocale } from '@/features/invite/context'
import { formatShortDate } from '@/features/invite/format'
import { readableOn } from '@/features/themes/css'
import type { ThemeTokens } from '@/features/themes/schema'
import { renderEmail, type EmailColors } from '@/lib/email/layout'
import { sendMail } from '@/lib/email/transport'
import { pickLocalized } from '@/lib/i18n/localized'
import { createAdminClient } from '@/lib/supabase/admin'

export function emailColors(tokens: ThemeTokens): EmailColors {
  const c = tokens.colors
  return { ...c, onPrimary: readableOn(c.primary) }
}

/** Linhas "pergunta: resposta" de uma submissão (só campos respondidos). */
export function answerRows(
  schema: FieldSchema,
  data: Record<string, unknown>,
  locale: string,
  yesNo: { yes: string; no: string },
): [string, string][] {
  return answerableFields(schema)
    .map(
      (f) =>
        [pickLocalized(f.label, locale), formatAnswer(f, data[f.key], locale, yesNo)] as [
          string,
          string,
        ],
    )
    .filter(([, value]) => value !== '')
}

/** Emails de uma resposta nova (ou editada): confirmação ao convidado e aviso aos anfitriões. */
export async function sendSubmissionEmails(input: {
  ctx: BlockContext
  schema: FieldSchema
  data: Record<string, unknown>
  editUrl: string
  adminUrl: string
  deadline: string | null
  isEdit?: boolean
}) {
  const { ctx, schema, data, editUrl, adminUrl, deadline } = input
  const { event } = ctx
  const eventName = eventHeadline(ctx)
  const guestName = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : '—'
  const colors = emailColors(ctx.tokens)
  const jobs: Promise<unknown>[] = []

  // 1. Confirmação ao convidado (se deixou email).
  const guestEmail = typeof data.email === 'string' ? data.email.trim() : ''
  if (guestEmail && !input.isEdit) {
    const t = await getTranslations({ locale: uiLocale(ctx.locale), namespace: 'email' })
    const yesNo = { yes: t('yes'), no: t('no') }
    const mail = renderEmail({
      lang: ctx.locale,
      colors,
      preheader: t('guestPreheader'),
      title: t('guestTitle'),
      paragraphs: [
        t('guestIntro', { name: guestName, event: eventName }),
        deadline
          ? t('guestEditNote', { date: formatShortDate(deadline, ctx.locale, event.timezone) })
          : t('guestEditNoteNoDate'),
      ],
      rows: answerRows(schema, data, ctx.locale, yesNo),
      button: { href: editUrl, label: t('guestButton') },
      footer: t('footer'),
    })
    jobs.push(
      sendMail({ to: guestEmail, subject: t('guestSubject', { event: eventName }), ...mail }),
    )
  }

  // 2. Aviso aos anfitriões (funcionalidade do pacote + preferência do anfitrião).
  if (ctx.features.email_notifications) {
    const recipients = await hostRecipients(event.id, 'notify_each_response')
    if (recipients.length) {
      const hostLocale = uiLocale(event.default_locale)
      const t = await getTranslations({ locale: hostLocale, namespace: 'email' })
      const mail = renderEmail({
        lang: hostLocale,
        colors,
        preheader: t('hostIntro', { name: guestName, event: eventName }),
        title: t('hostTitle'),
        paragraphs: [t('hostIntro', { name: guestName, event: eventName })],
        rows: answerRows(schema, data, hostLocale, { yes: t('yes'), no: t('no') }),
        button: { href: adminUrl, label: t('hostButton') },
        footer: `${t('hostSettings')} ${t('footer')}`,
      })
      jobs.push(
        sendMail({
          to: recipients,
          subject: t('hostSubject', { name: guestName, event: eventName }),
          replyTo: guestEmail || undefined,
          ...mail,
        }),
      )
    }
  }
  await Promise.allSettled(jobs)
}

/**
 * Emails dos anfitriões (role host) de um convite que têm a preferência ligada.
 * As preferências vivem em `events.settings` (por omissão: ligadas).
 */
export async function hostRecipients(
  eventId: string,
  setting: 'notify_each_response' | 'daily_digest',
) {
  const admin = createAdminClient()
  const [{ data: event }, { data: members }] = await Promise.all([
    admin.from('events').select('settings').eq('id', eventId).maybeSingle(),
    admin.from('event_members').select('user_id').eq('event_id', eventId).eq('role', 'host'),
  ])
  const settings = (event?.settings ?? {}) as Record<string, unknown>
  const enabled =
    setting === 'daily_digest' ? settings[setting] === true : settings[setting] !== false
  if (!enabled || !members?.length) return []
  const { data: profiles } = await admin
    .from('profiles')
    .select('email')
    .in(
      'id',
      members.map((m) => m.user_id),
    )
  return (profiles ?? []).map((p) => p.email).filter((e): e is string => Boolean(e))
}
