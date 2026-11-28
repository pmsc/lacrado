import { beforeAll, describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'

import { anonClient, EVENT_A, EVENT_B, FORM_B, serviceClient, userClient } from './clients'

/**
 * Critério de aceitação da Fase 1: um cliente não consegue ler nem alterar dados de
 * outro convite — aqui com sessões reais (JWT) através da API, como a app faz.
 */
describe('RLS com sessões reais', () => {
  let clientA: SupabaseClient<Database>
  let clientB: SupabaseClient<Database>

  beforeAll(async () => {
    clientA = await userClient('cliente-a@lacrado.test')
    clientB = await userClient('cliente-b@lacrado.test')
  })

  it('cada cliente só vê o seu convite', async () => {
    const a = await clientA.from('events').select('slug')
    const b = await clientB.from('events').select('slug')
    expect(a.data?.map((e) => e.slug)).toEqual(['teresa-e-paulo'])
    expect(b.data?.map((e) => e.slug)).toEqual(['festa-da-ana'])
  })

  it('o cliente A não lê as respostas, formulários nem visitas do convite B', async () => {
    for (const table of ['submissions', 'event_forms', 'page_views', 'event_members'] as const) {
      const { data, error } = await clientA.from(table).select('event_id').eq('event_id', EVENT_B)
      expect(error, table).toBeNull()
      expect(data, table).toEqual([])
    }
    const own = await clientA.from('submissions').select('id').eq('event_id', EVENT_A)
    expect(own.data?.length).toBeGreaterThan(0)
  })

  it('o cliente A não altera nem apaga respostas do convite B', async () => {
    const updated = await clientA
      .from('submissions')
      .update({ data: { hacked: true } })
      .eq('event_id', EVENT_B)
      .select('id')
    expect(updated.data).toEqual([])

    const deleted = await clientA.from('submissions').delete().eq('event_id', EVENT_B).select('id')
    expect(deleted.data).toEqual([])

    const check = await serviceClient().from('submissions').select('data').eq('event_id', EVENT_B)
    expect(check.data?.every((s) => !(s.data as Record<string, unknown>).hacked)).toBe(true)
    expect(check.data?.length).toBe(1)
  })

  it('o cliente A não insere respostas no convite B', async () => {
    const { error } = await clientA
      .from('submissions')
      .insert({ event_id: EVENT_B, form_id: FORM_B, data: {}, origin: 'admin' })
    expect(error?.code).toBe('42501')
  })

  it('o cliente A não lê dados internos, custos de domínios nem leads', async () => {
    for (const table of [
      'event_internal',
      'domain_registrations',
      'leads',
      'event_revisions',
    ] as const) {
      const { data } = await clientA.from(table).select('*')
      expect(data, table).toEqual([])
    }
  })

  it('ninguém se promove a owner', async () => {
    const { data: me } = await clientA.auth.getUser()
    const { error } = await clientA.from('profiles').update({ role: 'owner' }).eq('id', me.user!.id)
    expect(error).not.toBeNull()
    const { data } = await serviceClient()
      .from('profiles')
      .select('role')
      .eq('id', me.user!.id)
      .single()
    expect(data?.role).toBe('client')
  })

  it('a chave pública (anon) não lê convites, respostas nem a API dos convites', async () => {
    const anon = anonClient()
    const events = await anon.from('events').select('id')
    expect(events.error?.code).toBe('42501')
    const submissions = await anon.from('submissions').select('id')
    expect(submissions.error?.code).toBe('42501')
    const rpc = await anon.rpc('get_public_event', { p_slug: 'teresa-e-paulo' })
    expect(rpc.error).not.toBeNull()
  })

  it('o servidor (service role) lê o convite publicado pela API pública', async () => {
    const { data, error } = await serviceClient().rpc('get_public_event', {
      p_slug: 'teresa-e-paulo',
    })
    expect(error).toBeNull()
    expect(data).toMatchObject({ slug: 'teresa-e-paulo', locked: false })
  })
})
