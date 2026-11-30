import 'server-only'

import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

import { createClient } from '@/lib/supabase/server'

import { domainAlerts, todayInLisbon } from './logic'

/** Cartão do painel do Studio com as renovações e fins de período incluído próximos. */
export async function DomainAlertsCard() {
  const supabase = await createClient()
  const { data: regs } = await supabase
    .from('domain_registrations')
    .select('domain, renews_at, included_until, event_domain:event_domains(status)')
  const live = (regs ?? []).filter((r) => r.event_domain?.status !== 'removed')
  const alerts = domainAlerts(live, todayInLisbon())
  if (!alerts.length) return null
  const t = await getTranslations('studio.domains')
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-PT')
  return (
    <section
      aria-labelledby="alertas-dominios"
      className="rounded-xl border border-amber-300 bg-amber-50 p-5"
      data-testid="domain-alerts"
    >
      <h2 id="alertas-dominios" className="font-serif text-2xl font-semibold">
        {t('alertsTitle')}
      </h2>
      <ul className="mt-2 grid gap-1 text-sm">
        {alerts.map((a) => {
          const when = `${fmt(a.date)} (${a.days < 0 ? t('daysAgo', { days: -a.days }) : t('inDays', { days: a.days })})`
          return (
            <li key={`${a.domain}-${a.kind}`} data-testid="domain-alert">
              {a.kind === 'renewal'
                ? t('alertRenewal', { domain: a.domain, when })
                : t('alertIncluded', { domain: a.domain, when })}
            </li>
          )
        })}
      </ul>
      <Link
        href="/studio/dominios"
        className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
      >
        {t('title')} →
      </Link>
    </section>
  )
}
