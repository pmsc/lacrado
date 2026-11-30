import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'

type Client = SupabaseClient<Database>

export type GuestStatus = 'yes' | 'no' | 'pending'

export type GuestRow = {
  id: string
  name: string
  email: string | null
  phone: string | null
  maxParty: number
  groupId: string | null
  groupName: string | null
  token: string
  openedAt: string | null
  openCount: number
  remindedAt: string | null
  status: GuestStatus
  /** Pessoas confirmadas na resposta (quando vai). */
  partySize: number | null
}

export type GuestList = { guests: GuestRow[]; groups: { id: string; name: string }[] }

/** Lista de convidados com o estado da resposta (ao formulário principal ou a qualquer um). */
export async function loadGuests(supabase: Client, eventId: string): Promise<GuestList> {
  const [{ data: guests }, { data: groups }, { data: subs }] = await Promise.all([
    supabase
      .from('guests')
      .select(
        'id, name, email, phone, max_party, group_id, token, opened_at, open_count, reminded_at',
      )
      .eq('event_id', eventId)
      .order('name'),
    supabase.from('guest_groups').select('id, name').eq('event_id', eventId).order('name'),
    supabase
      .from('submissions')
      .select('guest_id, attending, party_size, created_at')
      .eq('event_id', eventId)
      .not('guest_id', 'is', null)
      .is('deleted_at', null)
      .order('created_at'),
  ])
  const groupName = new Map((groups ?? []).map((g) => [g.id, g.name]))
  const answer = new Map((subs ?? []).map((s) => [s.guest_id!, s]))
  return {
    groups: groups ?? [],
    guests: (guests ?? []).map((g) => {
      const s = answer.get(g.id)
      return {
        id: g.id,
        name: g.name,
        email: g.email,
        phone: g.phone,
        maxParty: g.max_party,
        groupId: g.group_id,
        groupName: g.group_id ? (groupName.get(g.group_id) ?? null) : null,
        token: g.token,
        openedAt: g.opened_at,
        openCount: g.open_count,
        remindedAt: g.reminded_at,
        status: !s ? 'pending' : s.attending === false ? 'no' : 'yes',
        partySize: s && s.attending !== false ? s.party_size : null,
      }
    }),
  }
}

export type DailyViews = { day: string; views: number }

/** Visitas por dia nos últimos `days` dias (inclui os dias sem visitas). */
export async function loadViews(supabase: Client, eventId: string, days = 30, today = new Date()) {
  const since = new Date(today.getTime() - (days - 1) * 86_400_000).toISOString().slice(0, 10)
  const { data } = await supabase
    .from('page_views')
    .select('day, views')
    .eq('event_id', eventId)
    .gte('day', since)
  const byDay = new Map((data ?? []).map((r) => [r.day, r.views]))
  const series: DailyViews[] = []
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(today.getTime() - i * 86_400_000).toISOString().slice(0, 10)
    series.push({ day, views: byDay.get(day) ?? 0 })
  }
  const { data: total } = await supabase.from('page_views').select('views').eq('event_id', eventId)
  return { series, total: (total ?? []).reduce((sum, r) => sum + r.views, 0) }
}

/** Link pessoal de um convidado a partir do endereço público do convite. */
export function personalLink(inviteUrl: string, token: string) {
  return `${inviteUrl.replace(/\/$/, '')}/?g=${token}`
}
