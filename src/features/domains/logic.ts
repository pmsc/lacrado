import type { DomainConfig, ProjectDomain } from '@/lib/vercel/domains-api'

/**
 * Regras dos domínios personalizados (puras, testadas em tests/unit/domains.test.ts).
 */

/** IP e CNAME que a Vercel indica por defeito (usados se a API não estiver disponível). */
export const VERCEL_APEX_IP = '76.76.21.21'
export const VERCEL_CNAME = 'cname.vercel-dns.com'

/** Sufixos de dois níveis comuns (o domínio registável é o nível seguinte). */
const TWO_LEVEL_SUFFIXES = [
  'com.pt',
  'org.pt',
  'edu.pt',
  'gov.pt',
  'co.uk',
  'org.uk',
  'com.br',
  'com.es',
]

const DOMAIN_RE = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/

/** Normaliza o que o owner escreveu (`https://WWW.Exemplo.pt/` → `www.exemplo.pt`). */
export function normalizeDomain(input: string) {
  return input
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '')
}

export type DomainCheck =
  { ok: true; domain: string } | { ok: false; error: 'invalid' | 'reserved' }

/** Valida um domínio próprio: formato e não pode ser o domínio da plataforma. */
export function checkDomain(input: string, rootDomain: string): DomainCheck {
  const domain = normalizeDomain(input)
  if (!DOMAIN_RE.test(domain)) return { ok: false, error: 'invalid' }
  const root = rootDomain.replace(/:\d+$/, '').toLowerCase()
  if (domain === root || domain.endsWith(`.${root}`) || domain.endsWith('.vercel.app')) {
    return { ok: false, error: 'reserved' }
  }
  return { ok: true, domain }
}

/** Domínio registável ("apex"): `convite.ana.pt` → `ana.pt`; `x.loja.com.pt` → `loja.com.pt`. */
export function apexOf(domain: string) {
  const labels = domain.split('.')
  const lastTwo = labels.slice(-2).join('.')
  const keep = TWO_LEVEL_SUFFIXES.includes(lastTwo) ? 3 : 2
  return labels.slice(-keep).join('.')
}

export const isApex = (domain: string, apexName = apexOf(domain)) => domain === apexName

export type DnsRecord = {
  type: 'A' | 'CNAME' | 'TXT'
  /** Nome no painel DNS: `@` para o apex, senão a parte antes do apex (ex.: `www`). */
  name: string
  value: string
  purpose: 'routing' | 'verification'
}

function hostLabel(fqdn: string, apex: string) {
  if (fqdn === apex) return '@'
  return fqdn.endsWith(`.${apex}`) ? fqdn.slice(0, -(apex.length + 1)) : fqdn
}

/**
 * Registos DNS a criar: A (apex) ou CNAME (subdomínio) para apontar para a Vercel, e os
 * TXT de verificação que a Vercel pedir (quando o domínio já foi usado noutra conta).
 */
export function dnsInstructions(
  domain: string,
  vercel: { project?: ProjectDomain | null; config?: DomainConfig | null } = {},
): DnsRecord[] {
  const apex = vercel.project?.apexName ?? apexOf(domain)
  const records: DnsRecord[] = []
  if (isApex(domain, apex)) {
    const ip =
      [...(vercel.config?.recommendedIPv4 ?? [])].sort((a, b) => a.rank - b.rank)[0]?.value[0] ??
      VERCEL_APEX_IP
    records.push({ type: 'A', name: '@', value: ip, purpose: 'routing' })
  } else {
    const cname =
      [...(vercel.config?.recommendedCNAME ?? [])].sort((a, b) => a.rank - b.rank)[0]?.value ??
      VERCEL_CNAME
    records.push({
      type: 'CNAME',
      name: hostLabel(domain, apex),
      value: cname.replace(/\.$/, ''),
      purpose: 'routing',
    })
  }
  for (const v of vercel.project?.verification ?? []) {
    if (v.type.toUpperCase() !== 'TXT') continue
    records.push({
      type: 'TXT',
      name: hostLabel(v.domain, apex),
      value: v.value,
      purpose: 'verification',
    })
  }
  return records
}

export type DomainStatus = 'pending' | 'verifying' | 'active' | 'error' | 'removed'

/** Estado a partir das respostas da Vercel: ativo = verificado e DNS bem configurado. */
export function statusFromVercel(
  project: ProjectDomain,
  config: DomainConfig | null,
): DomainStatus {
  if (project.verified && config && !config.misconfigured) return 'active'
  return 'verifying'
}

// ── Alertas de renovação ────────────────────────────────────────────────────

export type RegistrationLike = {
  domain: string
  renews_at: string | null
  included_until: string | null
  auto_renew?: boolean
}

export type DomainAlert = {
  domain: string
  kind: 'renewal' | 'included_end'
  date: string
  /** Dias até à data (negativo = já passou). */
  days: number
}

export const ALERT_WINDOW_DAYS = 30

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/**
 * Alertas do Studio: renovação a ≤ 30 dias (ou em atraso) e fim do período incluído no
 * pacote a ≤ 30 dias (ou já terminado há menos de 30 dias). Ordenados pela data.
 */
export function domainAlerts(registrations: RegistrationLike[], today: string): DomainAlert[] {
  const alerts: DomainAlert[] = []
  for (const r of registrations) {
    if (r.renews_at) {
      const days = daysBetween(today, r.renews_at)
      if (days <= ALERT_WINDOW_DAYS)
        alerts.push({ domain: r.domain, kind: 'renewal', date: r.renews_at, days })
    }
    if (r.included_until) {
      const days = daysBetween(today, r.included_until)
      if (days <= ALERT_WINDOW_DAYS && days >= -ALERT_WINDOW_DAYS) {
        alerts.push({ domain: r.domain, kind: 'included_end', date: r.included_until, days })
      }
    }
  }
  return alerts.sort((a, b) => a.date.localeCompare(b.date))
}

/** Data de hoje (AAAA-MM-DD) no fuso de Lisboa. */
export function todayInLisbon(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon' }).format(now)
}

/** Dias em que a tarefa diária avisa o owner por email (para não enviar todos os dias). */
const NOTIFY_DAYS = [30, 14, 7, 3, 1, 0]

/** Alertas a enviar hoje: nos marcos acima e, em atraso, uma vez por semana. */
export function alertsToNotify(alerts: DomainAlert[]) {
  return alerts.filter((a) => NOTIFY_DAYS.includes(a.days) || (a.days < 0 && a.days % 7 === 0))
}
