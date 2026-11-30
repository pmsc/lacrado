'use server'

import { refresh } from 'next/cache'
import { z } from 'zod'

import { emailConfigured } from '@/lib/email/transport'

import { manageAccess } from './access'
import { parseGuestCsv } from './csv'
import { sendReminders } from './reminders'

export type GuestActionResult =
  | { ok: true; imported?: number; skipped?: { line: number; message: string }[]; sent?: number }
  | { ok: false; error: 'forbidden' | 'invalid' | 'unknown' | 'not_configured'; detail?: string }

const guestSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.union([z.email(), z.literal('')]).transform((v) => (v ? v.toLowerCase() : null)),
  phone: z
    .string()
    .trim()
    .max(30)
    .transform((v) => v || null),
  maxParty: z.coerce.number().int().min(1).max(50),
  group: z
    .string()
    .trim()
    .max(80)
    .transform((v) => v || null),
})

export type GuestFormInput = z.input<typeof guestSchema>

type Access = NonNullable<Awaited<ReturnType<typeof manageAccess>>>

/** Grupo pelo nome (cria se não existir). Só com a feature `guest_groups`. */
async function groupIdFor(access: Access, name: string | null, cache = new Map<string, string>()) {
  if (!name || !access.features.guest_groups) return null
  const key = name.toLowerCase()
  if (cache.has(key)) return cache.get(key)!
  const { supabase, event } = access
  const { data: existing } = await supabase
    .from('guest_groups')
    .select('id, name')
    .eq('event_id', event.id)
    .ilike('name', name)
    .maybeSingle()
  const id =
    existing?.id ??
    (await supabase.from('guest_groups').insert({ event_id: event.id, name }).select('id').single())
      .data?.id ??
    null
  if (id) cache.set(key, id)
  return id
}

export async function saveGuest(
  slug: string,
  input: GuestFormInput,
  id?: string,
): Promise<GuestActionResult> {
  const access = await manageAccess(slug)
  if (!access || !access.features.guest_links) return { ok: false, error: 'forbidden' }
  const parsed = guestSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'invalid' }
  const g = parsed.data
  const row = {
    name: g.name,
    email: g.email,
    phone: g.phone,
    max_party: g.maxParty,
    group_id: await groupIdFor(access, g.group),
  }
  const { error } = id
    ? await access.supabase.from('guests').update(row).eq('id', id).eq('event_id', access.event.id)
    : await access.supabase.from('guests').insert({ event_id: access.event.id, ...row })
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  refresh()
  return { ok: true }
}

export async function deleteGuest(slug: string, id: string): Promise<GuestActionResult> {
  const access = await manageAccess(slug)
  if (!access || !access.features.guest_links) return { ok: false, error: 'forbidden' }
  if (!z.uuid().safeParse(id).success) return { ok: false, error: 'invalid' }
  const { error } = await access.supabase
    .from('guests')
    .delete()
    .eq('id', id)
    .eq('event_id', access.event.id)
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  refresh()
  return { ok: true }
}

/** Importa convidados de um CSV. Linhas com erro são ignoradas e devolvidas. */
export async function importGuests(slug: string, csv: string): Promise<GuestActionResult> {
  const access = await manageAccess(slug)
  if (!access || !access.features.guest_import) return { ok: false, error: 'forbidden' }
  if (csv.length > 500_000) return { ok: false, error: 'invalid' }
  const { rows, errors } = parseGuestCsv(csv)
  if (!rows.length) return { ok: true, imported: 0, skipped: errors }
  const cache = new Map<string, string>()
  const inserts = []
  for (const r of rows) {
    inserts.push({
      event_id: access.event.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      max_party: r.maxParty,
      group_id: await groupIdFor(access, r.group, cache),
    })
  }
  const { error } = await access.supabase.from('guests').insert(inserts)
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  refresh()
  return { ok: true, imported: rows.length, skipped: errors }
}

/** "Enviar lembretes agora": a quem não respondeu (e não recebeu lembrete nas últimas 24 h). */
export async function sendRemindersNow(slug: string): Promise<GuestActionResult> {
  const access = await manageAccess(slug)
  if (!access || !access.features.reminders) return { ok: false, error: 'forbidden' }
  if (!emailConfigured()) return { ok: false, error: 'not_configured' }
  const sent = await sendReminders(access.event.id, 'manual')
  refresh()
  return { ok: true, sent }
}

/** Lembretes automáticos: ligados/desligados e quantos dias antes do prazo. */
export async function saveReminderSettings(
  slug: string,
  enabled: boolean,
  days: number,
): Promise<GuestActionResult> {
  const access = await manageAccess(slug)
  if (!access || !access.features.reminders) return { ok: false, error: 'forbidden' }
  const parsed = z
    .object({ enabled: z.boolean(), days: z.number().int().min(1).max(30) })
    .safeParse({
      enabled,
      days,
    })
  if (!parsed.success) return { ok: false, error: 'invalid' }
  const { error } = await access.supabase.rpc('update_event_settings', {
    p_event_id: access.event.id,
    p_settings: { reminders_enabled: parsed.data.enabled, reminder_days: parsed.data.days },
  })
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  refresh()
  return { ok: true }
}
