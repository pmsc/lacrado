import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'

import { createAdminClient } from '@/lib/supabase/admin'

import { eventCacheTag, publicEventSchema, type PublicEventResult } from './schema'

/**
 * Leitura pública de um convite, a partir do servidor (service role → RPC
 * `get_public_event`, que só devolve convites publicados e só campos públicos).
 */
async function fetchPublicEvent(slug: string, password?: string) {
  const { data, error } = await createAdminClient().rpc('get_public_event', {
    p_slug: slug,
    ...(password ? { p_password: password } : {}),
  })
  if (error) throw new Error(`get_public_event(${slug}): ${error.message}`)
  if (data === null) return null
  const parsed = publicEventSchema.safeParse(data)
  if (!parsed.success) {
    console.error(`[convite ${slug}] dados inválidos`, parsed.error.issues)
    return null
  }
  return parsed.data
}

/**
 * Versão em cache (partilhada por todos os convidados). Convites com password
 * devolvem só `{ locked: true, … }` — o conteúdo nunca entra nesta cache.
 * Invalida-se com `updateTag(eventCacheTag(slug))` quando o convite muda.
 */
export async function getPublicEvent(slug: string): Promise<PublicEventResult | null> {
  'use cache'
  cacheTag(eventCacheTag(slug))
  const event = await fetchPublicEvent(slug)
  // Um slug inexistente pode passar a existir: não guardar o "não existe" muito tempo.
  if (event) cacheLife('hours')
  else cacheLife('minutes')
  return event
}

/** Convite protegido, com a password já validada (nunca em cache). */
export async function getUnlockedEvent(slug: string, password: string) {
  const event = await fetchPublicEvent(slug, password)
  return event && !event.locked ? event : null
}
