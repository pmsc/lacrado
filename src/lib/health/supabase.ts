import 'server-only'

import { clientEnv } from '@/lib/env/client'

export type ServiceStatus = 'ok' | 'error'

/**
 * Verifica se o projeto Supabase responde com o URL e a chave pública configurados.
 * Usa o endpoint de saúde do Auth, que não depende de nenhuma tabela.
 */
export async function checkSupabase(): Promise<ServiceStatus> {
  try {
    const res = await fetch(`${clientEnv.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY },
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    })
    return res.ok ? 'ok' : 'error'
  } catch {
    return 'error'
  }
}
