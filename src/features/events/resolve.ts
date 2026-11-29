import 'server-only'

import { cookies } from 'next/headers'

import { openPassword, unlockCookieName } from './password'
import { getPublicEvent, getUnlockedEvent } from './public'
import type { PublicEvent } from './schema'

/**
 * Convite visível para o pedido atual: público, ou protegido com cookie de acesso
 * válido. Para rotas auxiliares (.ics); nunca devolve conteúdo sem a password.
 */
export async function getVisibleEvent(slug: string): Promise<PublicEvent | null> {
  return (await getVisibleEventWithAccess(slug))?.event ?? null
}

/** Igual, mas devolve também a password do cookie de acesso (para as RPCs que a pedem). */
export async function getVisibleEventWithAccess(
  slug: string,
): Promise<{ event: PublicEvent; password: string | null } | null> {
  const event = await getPublicEvent(slug)
  if (!event) return null
  if (!event.locked) return { event, password: null }
  const password = openPassword(slug, (await cookies()).get(unlockCookieName(slug))?.value)
  const unlocked = password ? await getUnlockedEvent(slug, password) : null
  return unlocked && password ? { event: unlocked, password } : null
}
