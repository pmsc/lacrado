import { createServerClient } from '@supabase/ssr'
import type { NextRequest, NextResponse } from 'next/server'

import { clientEnv } from '@/lib/env/client'
import type { Database } from '@/types/database'

/** Há cookies de sessão do Supabase neste pedido? (evita trabalho para visitantes anónimos) */
export function hasSupabaseSession(request: NextRequest) {
  return request.cookies
    .getAll()
    .some(({ name }) => name.startsWith('sb-') && name.includes('-auth-token'))
}

/**
 * Renova a sessão Supabase (se existir) e escreve os cookies atualizados tanto no
 * pedido (para os Server Components deste pedido) como na resposta (para o browser).
 *
 * `buildResponse` é chamado de novo depois de atualizar os cookies do pedido, para que
 * rewrites/next() levem os cookies novos.
 */
export async function updateSession(
  request: NextRequest,
  buildResponse: (request: NextRequest) => NextResponse,
): Promise<NextResponse> {
  let response = buildResponse(request)
  if (!hasSupabaseSession(request)) return response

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
  await supabase.auth.getClaims()

  return response
}
