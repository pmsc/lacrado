'use server'

import { refresh } from 'next/cache'
import { z } from 'zod'

import { requireOwner } from '@/lib/auth/guards'
import { clientEnv } from '@/lib/env/client'
import { createClient } from '@/lib/supabase/server'
import { vercelDomains } from '@/lib/vercel'

import { apexOf, checkDomain, isApex, type DomainStatus } from './logic'
import { addToVercel, syncDomain } from './sync'

/**
 * Ações do Studio para domínios personalizados (só owner; o RLS volta a verificar).
 * Com a Vercel configurada (VERCEL_API_TOKEN + VERCEL_PROJECT_ID) o domínio é adicionado
 * ao projeto e o estado vem da Vercel; sem ela, o owner adiciona-o à mão no painel da
 * Vercel e marca-o aqui como ativo.
 */

export type DomainActionResult =
  | { ok: true; status?: DomainStatus }
  | {
      ok: false
      error: 'invalid' | 'reserved' | 'taken' | 'vercel' | 'not_configured' | 'unknown'
      detail?: string
    }

async function owner() {
  const access = await requireOwner('/studio')
  if (!access.ok) throw new Error('forbidden')
  return createClient()
}

type Supabase = Awaited<ReturnType<typeof createClient>>

/** Insere (ou reativa, se tinha sido removido) uma linha em `event_domains`. */
async function upsertDomain(
  supabase: Supabase,
  eventId: string,
  domain: string,
  opts: { isPrimary: boolean; redirectToPrimary: boolean },
): Promise<{ id: string } | { error: 'taken' | 'unknown' }> {
  const { data: existing } = await supabase
    .from('event_domains')
    .select('id, event_id, status')
    .eq('domain', domain)
    .maybeSingle()
  if (existing && existing.status !== 'removed') {
    return existing.event_id === eventId ? { id: existing.id } : { error: 'taken' }
  }
  const fields = {
    event_id: eventId,
    is_primary: opts.isPrimary,
    redirect_to_primary: opts.redirectToPrimary,
    status: 'pending' as const,
    vercel: {},
    verification: [],
    verified_at: null,
    last_checked_at: null,
  }
  const { data, error } = existing
    ? await supabase
        .from('event_domains')
        .update(fields)
        .eq('id', existing.id)
        .select('id')
        .single()
    : await supabase
        .from('event_domains')
        .insert({ domain, ...fields })
        .select('id')
        .single()
  if (error || !data) return { error: 'unknown' }
  return { id: data.id }
}

export async function addDomain(eventId: string, input: string): Promise<DomainActionResult> {
  const supabase = await owner()
  if (!z.uuid().safeParse(eventId).success) return { ok: false, error: 'unknown' }
  const checked = checkDomain(input, clientEnv.NEXT_PUBLIC_ROOT_DOMAIN)
  if (!checked.ok) return { ok: false, error: checked.error }
  const domain = checked.domain

  // Apex → também www (redireciona para o apex). Subdomínio (ex.: convite.ana.pt) → só ele.
  const apex = isApex(domain) ? domain : null
  const main = await upsertDomain(supabase, eventId, domain, {
    isPrimary: true,
    redirectToPrimary: false,
  })
  if ('error' in main) return { ok: false, error: main.error }
  const www = apex
    ? await upsertDomain(supabase, eventId, `www.${apex}`, {
        isPrimary: false,
        redirectToPrimary: true,
      })
    : null
  const rows = [
    { id: main.id, domain },
    ...(www && 'id' in www ? [{ id: www.id, domain: `www.${apex}` }] : []),
  ]

  const vercel = vercelDomains()
  if (!vercel) {
    refresh()
    return { ok: true, status: 'pending' }
  }
  const failure = await addToVercel(vercel, domain)
  if (!failure && apex && rows[1]) await addToVercel(vercel, rows[1].domain, apex)
  if (failure) {
    await supabase
      .from('event_domains')
      .update({ status: 'error', vercel: { error: failure } })
      .eq('id', main.id)
    refresh()
    return { ok: false, error: 'vercel', detail: failure.message }
  }
  let status: DomainStatus = 'verifying'
  for (const row of rows) {
    const s = await syncDomain(supabase, { ...row, status: 'pending' }, vercel)
    if (row.id === main.id) status = s
  }
  refresh()
  return { ok: true, status }
}

async function domainRow(supabase: Supabase, id: string) {
  if (!z.uuid().safeParse(id).success) return null
  const { data } = await supabase
    .from('event_domains')
    .select('id, event_id, domain, status, verified_at, is_primary')
    .eq('id', id)
    .maybeSingle()
  return data
}

/** "Verificar agora": pede o estado à Vercel e grava-o. */
export async function checkDomainNow(id: string): Promise<DomainActionResult> {
  const supabase = await owner()
  const row = await domainRow(supabase, id)
  if (!row) return { ok: false, error: 'unknown' }
  const vercel = vercelDomains()
  if (!vercel) return { ok: false, error: 'not_configured' }
  const status = await syncDomain(supabase, row, vercel)
  // Num apex, verifica também o www que redireciona para ele.
  if (isApex(row.domain)) {
    const { data: www } = await supabase
      .from('event_domains')
      .select('id, domain, status, verified_at')
      .eq('event_id', row.event_id)
      .eq('domain', `www.${row.domain}`)
      .neq('status', 'removed')
      .maybeSingle()
    if (www) await syncDomain(supabase, www, vercel)
  }
  refresh()
  return { ok: true, status }
}

/** Sem a API da Vercel: o owner confirma à mão que o domínio já serve o convite. */
export async function setDomainActive(id: string, active: boolean): Promise<DomainActionResult> {
  const supabase = await owner()
  const row = await domainRow(supabase, id)
  if (!row) return { ok: false, error: 'unknown' }
  if (vercelDomains()) return { ok: false, error: 'unknown' }
  const now = new Date().toISOString()
  await supabase
    .from('event_domains')
    .update(
      active
        ? { status: 'active', verified_at: row.verified_at ?? now, last_checked_at: now }
        : { status: 'pending' },
    )
    .eq('id', id)
  refresh()
  return { ok: true, status: active ? 'active' : 'pending' }
}

/** Remove o domínio (e, num apex, o www que redireciona para ele). Fica no histórico. */
export async function removeDomain(id: string): Promise<DomainActionResult> {
  const supabase = await owner()
  const row = await domainRow(supabase, id)
  if (!row) return { ok: false, error: 'unknown' }
  const targets = [row.domain]
  if (isApex(row.domain)) targets.push(`www.${apexOf(row.domain)}`)
  const vercel = vercelDomains()
  if (vercel) {
    for (const domain of targets) {
      // 404 = já não estava no projeto; continua.
      await vercel.removeProjectDomain(domain).catch(() => null)
    }
  }
  await supabase
    .from('event_domains')
    .update({ status: 'removed' })
    .eq('event_id', row.event_id)
    .in('domain', targets)
  refresh()
  return { ok: true, status: 'removed' }
}

const dateOrNull = z.union([z.iso.date(), z.literal('').transform(() => null), z.null()])
const centsOrNull = z.union([z.number().int().min(0).max(10_000_000), z.null()])

const registrationSchema = z.object({
  domain: z.string().min(4).max(253),
  registrar: z.string().trim().min(1).max(80),
  purchasedAt: dateOrNull,
  renewsAt: dateOrNull,
  includedUntil: dateOrNull,
  costCents: centsOrNull,
  priceCents: centsOrNull,
  autoRenew: z.boolean(),
  notes: z.string().trim().max(2000).nullable(),
})

export type RegistrationInput = z.input<typeof registrationSchema>

/** Dados de compra do domínio (registrar, datas, custo e preço): só o owner vê. */
export async function saveRegistration(input: RegistrationInput): Promise<DomainActionResult> {
  const supabase = await owner()
  const parsed = registrationSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid' }
  const r = parsed.data
  const { data: linked } = await supabase
    .from('event_domains')
    .select('id')
    .eq('domain', r.domain)
    .maybeSingle()
  const { error } = await supabase.from('domain_registrations').upsert(
    {
      domain: r.domain,
      event_domain_id: linked?.id ?? null,
      registrar: r.registrar,
      purchased_at: r.purchasedAt,
      renews_at: r.renewsAt,
      included_until: r.includedUntil,
      cost_cents: r.costCents,
      price_cents: r.priceCents,
      auto_renew: r.autoRenew,
      notes: r.notes || null,
    },
    { onConflict: 'domain' },
  )
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  refresh()
  return { ok: true }
}
