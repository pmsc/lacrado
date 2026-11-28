import { createServerClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { NextRequest, NextResponse } from 'next/server'

import { clientEnv } from '@/lib/env/client'
import type { Database } from '@/types/database'

/** Há cookies de sessão do Supabase neste pedido? (evita trabalho para visitantes anónimos) */
export function hasSupabaseSession(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

export type ProxySession = {
  /** Resposta final (com os cookies de sessão renovados, se for o caso). */
  response: () => NextResponse
  /** Cliente Supabase com a sessão do utilizador (RLS aplica-se); null sem sessão. */
  supabase: SupabaseClient<Database> | null
  /** id do utilizador autenticado; null sem sessão válida. */
  userId: string | null
}

/**
 * Renova a sessão Supabase (se existir) e escreve os cookies atualizados tanto no
 * pedido (para os Server Components deste pedido) como na resposta (para o browser).
 *
 * `buildResponse` é chamado de novo depois de atualizar os cookies do pedido, para que
 * rewrites/next() levem os cookies novos. Os cookies e headers de cache são copiados
 * para qualquer resposta construída depois (ex.: um redirect para o login).
 */
export async function updateSession(
  request: NextRequest,
  buildResponse: (request: NextRequest) => NextResponse,
): Promise<ProxySession> {
  let response = buildResponse(request)
  if (!hasSupabaseSession(request)) {
    return { response: () => response, supabase: null, userId: null }
  }

  const supabase = createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
          response = buildResponse(request)
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options)
          }
          for (const [key, value] of Object.entries(headers)) response.headers.set(key, value)
        },
      },
    },
  )

  // Não meter código entre a criação do cliente e esta chamada: é ela que renova o token.
  const { data } = await supabase.auth.getClaims()
  const userId = typeof data?.claims?.sub === 'string' ? data.claims.sub : null

  return { response: () => response, supabase, userId }
}

/** Copia cookies de sessão (e headers anti-cache) de uma resposta para outra. */
export function carrySession(from: NextResponse, to: NextResponse) {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie)
  const cacheControl = from.headers.get('cache-control')
  if (cacheControl) to.headers.set('cache-control', cacheControl)
  return to
}
