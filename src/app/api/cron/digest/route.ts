import { getTranslations } from 'next-intl/server'

import { eventHeadline } from '@/features/blocks/headline'
import { resolveText } from '@/features/blocks/values'
import { FALLBACK_TOKENS, uiLocale } from '@/features/invite/context'
import { emailColors, hostRecipients } from '@/features/notifications/submission-emails'
import { themeTokensSchema } from '@/features/themes/schema'
import { renderEmail } from '@/lib/email/layout'
import { sendMail } from '@/lib/email/transport'
import { serverEnv } from '@/lib/env/server'
import { getEventFeatures } from '@/lib/features'
import { inviteBaseUrl } from '@/lib/invite-url'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Resumo diário para os anfitriões (feature `daily_digest` + preferência ligada).
 * Chamado pela Vercel Cron (vercel.json), uma vez por dia, com
 * `Authorization: Bearer $CRON_SECRET`. Sem CRON_SECRET definido, não corre.
 */
export async function GET(request: Request) {
  const secret = serverEnv().CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }

  const admin = createAdminClient()
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data: events, error } = await admin
    .from('events')
    .select(
      'id, slug, details, settings, features, default_locale, theme:themes(tokens), package:packages(features)',
    )
    .in('status', ['published', 'closed'])
  if (error) return Response.json({ error: error.message }, { status: 500 })

  const report: { slug: string; sent: string }[] = []
  for (const e of events ?? []) {
    const features = getEventFeatures(e.package?.features, e.features)
    const settings = (e.settings ?? {}) as Record<string, unknown>
    if (!features.daily_digest || settings.daily_digest !== true) continue

    const { data: rows } = await admin
      .from('submissions')
      .select('attending, party_size, created_at')
      .eq('event_id', e.id)
      .is('deleted_at', null)
    const all = rows ?? []
    const fresh = all.filter((r) => r.created_at >= since).length
    if (fresh === 0) continue

    const recipients = await hostRecipients(e.id, 'daily_digest')
    if (!recipients.length) continue

    const locale = uiLocale(e.default_locale)
    const t = await getTranslations({ locale, namespace: 'email' })
    const details = (e.details ?? {}) as Record<string, unknown>
    const name = eventHeadline({
      event: { details } as never,
      text: (v) => resolveText(v, locale, e.default_locale),
      t: () => e.slug,
    })
    const yes = all.filter((r) => r.attending === true)
    const tokens = themeTokensSchema.safeParse(e.theme?.tokens)
    const mail = renderEmail({
      lang: locale,
      colors: emailColors(tokens.success ? tokens.data : FALLBACK_TOKENS),
      preheader: t('digestIntro', { count: fresh, event: name }),
      title: t('digestTitle'),
      paragraphs: [
        t('digestIntro', { count: fresh, event: name }),
        t('digestTotals', {
          yes: yes.length,
          people: yes.reduce((sum, r) => sum + (r.party_size ?? 1), 0),
          no: all.filter((r) => r.attending === false).length,
        }),
      ],
      button: { href: `${inviteBaseUrl(e.slug)}/admin`, label: t('hostButton') },
      footer: `${t('hostSettings')} ${t('footer')}`,
    })
    const sent = await sendMail({
      to: recipients,
      subject: t('digestSubject', { event: name }),
      ...mail,
    })
    report.push({ slug: e.slug, sent })
  }
  return Response.json({ ok: true, report })
}
