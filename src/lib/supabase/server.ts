import 'server-only'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { clientEnv } from '@/lib/env/client'
import type { Database } from '@/types/database'

/**
 * Cliente Supabase para Server Components, Server Actions e Route Handlers.
 * Usa a sessão do utilizador (cookies) — o RLS aplica-se.
 * Criar um por pedido; nunca partilhar entre pedidos.
 */
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options)
            }
          } catch {
            // Chamado a partir de um Server Component (só leitura). O proxy trata
            // da renovação da sessão, por isso pode ser ignorado.
          }
        },
      },
    },
  )
}
