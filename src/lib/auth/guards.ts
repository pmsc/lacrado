import 'server-only'

import { redirect } from 'next/navigation'

import { createClient } from '@/lib/supabase/server'

import { loginUrl } from './paths'
import { getCurrentUser, type CurrentUser } from './session'

/**
 * Guards para Server Components e Server Actions. O proxy já bloqueia estes acessos
 * (redirect para o login / 403), mas cada página e ação volta a verificar aqui:
 * o proxy nunca é a única barreira.
 */

/** Exige sessão; sem sessão vai para o login com `?next=`. */
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect(loginUrl(next))
  return user
}

export type OwnerCheck = { ok: true; user: CurrentUser } | { ok: false; user: CurrentUser }

/** Exige o papel owner (Studio). */
export async function requireOwner(next = '/studio'): Promise<OwnerCheck> {
  const user = await requireUser(next)
  return { ok: user.role === 'owner', user }
}

export type EventAccess =
  | {
      ok: true
      user: CurrentUser
      event: { id: string; slug: string; title: string; status: string }
      role: 'owner' | 'host' | 'viewer'
    }
  | { ok: false; user: CurrentUser }

/**
 * Exige ser membro do convite (ou owner). Um convite inexistente e um convite
 * alheio dão a mesma resposta, para não revelar que slugs existem.
 */
export async function requireEventMember(slug: string, next: string): Promise<EventAccess> {
  const user = await requireUser(next)
  const supabase = await createClient()

  // O RLS só devolve o convite se o utilizador for membro ou owner.
  const { data: event } = await supabase
    .from('events')
    .select('id, slug, title, status')
    .eq('slug', slug)
    .maybeSingle()
  if (!event) return { ok: false, user }

  if (user.role === 'owner') return { ok: true, user, event, role: 'owner' }

  const { data: member } = await supabase
    .from('event_members')
    .select('role')
    .eq('event_id', event.id)
    .eq('user_id', user.id)
    .maybeSingle()
  if (!member) return { ok: false, user }

  return { ok: true, user, event, role: member.role }
}
