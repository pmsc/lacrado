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
  const event = await getPublicEvent(slug)
  if (!event) return null
  if (!event.locked) return event
  const password = openPassword(slug, (await cookies()).get(unlockCookieName(slug))?.value)
  return password ? getUnlockedEvent(slug, password) : null
}
