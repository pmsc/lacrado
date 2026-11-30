import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'
import type { DomainConfig, ProjectDomain } from '@/lib/vercel/domains-api'

import { dnsInstructions, type DnsRecord, type DomainStatus } from './logic'

type Client = SupabaseClient<Database>

/** O que guardamos em `event_domains.vercel`: as últimas respostas e o último erro. */
export type StoredVercel = {
  project?: ProjectDomain | null
  config?: DomainConfig | null
  error?: { code: string; message: string } | null
}

export type Registration = {
  registrar: string
  purchasedAt: string | null
  renewsAt: string | null
  includedUntil: string | null
  costCents: number | null
  priceCents: number | null
  autoRenew: boolean
  notes: string | null
}

export type StudioDomain = {
  id: string
  eventId: string
  domain: string
  isPrimary: boolean
  redirectToPrimary: boolean
  status: DomainStatus
  records: DnsRecord[]
  lastCheckedAt: string | null
  verifiedAt: string | null
  error: { code: string; message: string } | null
  registration: Registration | null
  event?: { id: string; slug: string; title: string } | null
}

const SELECT =
  'id, event_id, domain, is_primary, redirect_to_primary, status, vercel, last_checked_at, verified_at, event:events(id, slug, title)'

type Row = {
  id: string
  event_id: string
  domain: string
  is_primary: boolean
  redirect_to_primary: boolean
  status: DomainStatus
  vercel: unknown
  last_checked_at: string | null
  verified_at: string | null
  event: { id: string; slug: string; title: string } | null
}

type RegRow = Database['public']['Tables']['domain_registrations']['Row']

function toRegistration(r: RegRow | undefined): Registration | null {
  if (!r) return null
  return {
    registrar: r.registrar,
    purchasedAt: r.purchased_at,
    renewsAt: r.renews_at,
    includedUntil: r.included_until,
    costCents: r.cost_cents,
    priceCents: r.price_cents,
    autoRenew: r.auto_renew,
    notes: r.notes,
  }
}

function toStudioDomain(row: Row, regs: Map<string, RegRow>): StudioDomain {
  const vercel = (row.vercel ?? {}) as StoredVercel
  return {
    id: row.id,
    eventId: row.event_id,
    domain: row.domain,
    isPrimary: row.is_primary,
    redirectToPrimary: row.redirect_to_primary,
    status: row.status,
    records: dnsInstructions(row.domain, vercel),
    lastCheckedAt: row.last_checked_at,
    verifiedAt: row.verified_at,
    error: vercel.error ?? null,
    registration: toRegistration(regs.get(row.domain)),
    event: row.event,
  }
}

/** Domínios (não removidos) de um convite ou de todos, com os dados de compra (só owner). */
export async function listDomains(supabase: Client, eventId?: string): Promise<StudioDomain[]> {
  let query = supabase
    .from('event_domains')
    .select(SELECT)
    .neq('status', 'removed')
    .order('created_at')
  if (eventId) query = query.eq('event_id', eventId)
  const { data } = await query
  const rows = (data ?? []) as unknown as Row[]
  if (!rows.length) return []
  const { data: regs } = await supabase
    .from('domain_registrations')
    .select('*')
    .in(
      'domain',
      rows.map((r) => r.domain),
    )
  const byDomain = new Map((regs ?? []).map((r) => [r.domain, r]))
  return rows.map((r) => toStudioDomain(r, byDomain))
}

/** Domínio principal ativo de um convite (para o link de partilha), ou null. */
export async function activeDomainFor(supabase: Client, eventId: string) {
  const { data } = await supabase
    .from('event_domains')
    .select('domain')
    .eq('event_id', eventId)
    .eq('status', 'active')
    .eq('is_primary', true)
    .order('created_at')
    .limit(1)
    .maybeSingle()
  return data?.domain ?? null
}
