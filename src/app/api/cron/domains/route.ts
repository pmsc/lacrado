import {
  alertsToNotify,
  domainAlerts,
  todayInLisbon,
  type DomainStatus,
} from '@/features/domains/logic'
import { syncDomain } from '@/features/domains/sync'
import { renderEmail } from '@/lib/email/layout'
import { sendMail } from '@/lib/email/transport'
import { clientEnv } from '@/lib/env/client'
import { serverEnv } from '@/lib/env/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { vercelDomains } from '@/lib/vercel'

/**
 * Tarefa diária dos domínios (vercel.json, `Authorization: Bearer $CRON_SECRET`):
 *  1. volta a pedir à Vercel o estado dos domínios ainda por verificar;
 *  2. avisa o owner por email das renovações e dos fins de período incluído próximos.
 */
export async function GET(request: Request) {
  const env = serverEnv()
  if (!env.CRON_SECRET || request.headers.get('authorization') !== `Bearer ${env.CRON_SECRET}`) {
    return Response.json({ error: 'unauthorized' }, { status: 401 })
  }
  const admin = createAdminClient()

  const checked: { domain: string; status: DomainStatus }[] = []
  const vercel = vercelDomains()
  if (vercel) {
    const { data: pending } = await admin
      .from('event_domains')
      .select('id, domain, status, verified_at')
      .in('status', ['pending', 'verifying', 'error'])
      .limit(50)
    for (const row of pending ?? []) {
      checked.push({ domain: row.domain, status: await syncDomain(admin, row, vercel) })
    }
  }

  const { data: regs } = await admin
    .from('domain_registrations')
    .select('domain, renews_at, included_until, auto_renew, event_domain:event_domains(status)')
  const live = (regs ?? []).filter((r) => r.event_domain?.status !== 'removed')
  const alerts = alertsToNotify(domainAlerts(live, todayInLisbon()))

  let email = 'skipped'
  if (alerts.length && env.OWNER_EMAIL) {
    const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-PT')
    const mail = renderEmail({
      lang: 'pt',
      preheader: `${alerts.length} alerta(s) de domínios`,
      title: 'Domínios a tratar',
      paragraphs: ['Estes domínios precisam de atenção:'],
      rows: alerts.map((a) => [
        a.domain,
        `${a.kind === 'renewal' ? 'Renovação' : 'Fim do período incluído'}: ${fmt(a.date)} (${
          a.days < 0 ? `há ${-a.days} dias` : a.days === 0 ? 'hoje' : `daqui a ${a.days} dias`
        })`,
      ]),
      button: {
        href: `${clientEnv.NEXT_PUBLIC_SITE_URL}/studio/dominios`,
        label: 'Ver domínios no Studio',
      },
      footer: 'Enviado por Lacrado — tarefa diária dos domínios.',
    })
    email = await sendMail({
      to: env.OWNER_EMAIL,
      subject: `Lacrado · ${alerts.length} domínio(s) a tratar`,
      ...mail,
    })
  }
  return Response.json({ checked, alerts, email })
}
