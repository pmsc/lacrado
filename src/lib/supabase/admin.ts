import 'server-only'

import { createClient } from '@supabase/supabase-js'

import { clientEnv } from '@/lib/env/client'
import { serverEnv } from '@/lib/env/server'
import type { Database } from '@/types/database'

/**
 * Cliente com a chave secreta (service role): IGNORA o RLS.
 * Usar só em código de servidor muito delimitado (ex.: gravar uma submissão pública
 * depois de validada, scripts de administração). Nunca expor ao browser.
 */
export function createAdminClient() {
  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv().SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  )
}
