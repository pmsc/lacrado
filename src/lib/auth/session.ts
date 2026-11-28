import 'server-only'

import { cache } from 'react'

import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database'

export type CurrentUser = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'id' | 'email' | 'full_name' | 'role' | 'locale'
>

/**
 * Utilizador autenticado (ou null), lido uma vez por pedido.
 * Usa getClaims() — valida o JWT — e nunca confia só no cookie.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (typeof userId !== 'string') return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, locale')
    .eq('id', userId)
    .maybeSingle()
  return profile
})
