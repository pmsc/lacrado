import 'server-only'

import { getTranslations } from 'next-intl/server'

import { eventHeadline } from '@/features/blocks/headline'
import { resolveText } from '@/features/blocks/values'
import { activeDomainFor } from '@/features/domains/data'
import { formatShortDate } from '@/features/invite/format'
import { FALLBACK_TOKENS, uiLocale } from '@/features/invite/context'
import { emailColors } from '@/features/notifications/submission-emails'
import { themeTokensSchema } from '@/features/themes/schema'
import { renderEmail } from '@/lib/email/layout'
import { sendMail } from '@/lib/email/transport'
import { getEventFeatures } from '@/lib/features'
import { publicInviteUrl } from '@/lib/invite-url'
import { createAdminClient } from '@/lib/supabase/admin'

import { loadGuests, personalLink } from './data'
import {
  DEFAULT_REMINDER_DAYS,
  guestsToRemind,
  inReminderWindow,
  responseDeadline,
} from './reminder-logic'

type Admin = ReturnType<typeof createAdminClient>

async function eventForReminders(admin: Admin, eventId: string) {
  const { data: e } = await admin
    .from('events')
    .select(
      'id, slug, status, details, settings, features, default_locale, timezone, rsvp_deadline, theme:themes(tokens), package:packages(features), forms:event_forms(closes_at, sort_order, created_at)',
    )
    .eq('id', eventId)
    .single()
  return e
}

/**
 * Envia lembretes aos convidados sem resposta (com email), com o link pessoal.
 * `manual`: botão do anfitrião (fora da janela automática). Devolve quantos saíram.
 */
export async function sendReminders(eventId: string, mode: 'auto' | 'manual') {
  const admin = createAdminClient()
  const e = await eventForReminders(admin, eventId)
  if (!e || !['published'].includes(e.status)) return 0
  const features = getEventFeatures(e.package?.features, e.features)
  if (!features.reminders || !features.guest_links) return 0

  const { guests } = await loadGuests(admin, e.id)
  const targets = guestsToRemind(guests, mode)
  if (!targets.length) return 0

  const base = publicInviteUrl(e.slug, await activeDomainFor(admin, e.id))
  const tokens = themeTokensSchema.safeParse(e.theme?.tokens)
  const colors = emailColors(tokens.success ? tokens.data : FALLBACK_TOKENS)
  const mainForm = [...(e.forms ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
  )[0]
  const deadline = responseDeadline(mainForm?.closes_at, e.rsvp_deadline)
  const details = (e.details ?? {}) as Record<string, unknown>

  let sent = 0
  for (const g of targets) {
    const locale = uiLocale(e.default_locale)
    const t = await getTranslations({ locale, namespace: 'email' })
    const name = eventHeadline({
      event: { details } as never,
      text: (v) => resolveText(v, locale, e.default_locale),
      t: () => e.slug,
    })
    const mail = renderEmail({
      lang: locale,
      colors,
      preheader: t('reminderIntro', { name: g.name, event: name }),
      title: t('reminderTitle'),
      paragraphs: [
        t('reminderIntro', { name: g.name, event: name }),
        ...(deadline
          ? [t('reminderDeadline', { date: formatShortDate(deadline, locale, e.timezone) })]
          : []),
      ],
      button: { href: personalLink(base, g.token), label: t('reminderButton') },
      footer: `${t('reminderFooter')} ${t('footer')}`,
    })
    const result = await sendMail({
      to: g.email!,
      subject: t('reminderSubject', { event: name }),
      ...mail,
    })
    if (result === 'sent') {
      sent++
      await admin.from('guests').update({ reminded_at: new Date().toISOString() }).eq('id', g.id)
    }
  }
  return sent
}

/** Tarefa diária: convites com lembretes ligados e dentro da janela antes do prazo. */
export async function runReminders() {
  const admin = createAdminClient()
  const { data: events } = await admin
    .from('events')
    .select(
      'id, slug, settings, rsvp_deadline, forms:event_forms(closes_at, sort_order, created_at)',
    )
    .eq('status', 'published')
  const report: { slug: string; sent: number }[] = []
  for (const e of events ?? []) {
    const settings = (e.settings ?? {}) as Record<string, unknown>
    if (settings.reminders_enabled !== true) continue
    const days =
      typeof settings.reminder_days === 'number' ? settings.reminder_days : DEFAULT_REMINDER_DAYS
    const mainForm = [...(e.forms ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
    )[0]
    if (!inReminderWindow(responseDeadline(mainForm?.closes_at, e.rsvp_deadline), days)) continue
    report.push({ slug: e.slug, sent: await sendReminders(e.id, 'auto') })
  }
  return report
}
