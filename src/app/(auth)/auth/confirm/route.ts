import type { EmailOtpType } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'

import { AUTH_NEXT_COOKIE, loginPathFor, safeNext } from '@/lib/auth/paths'
import { originFromHeaders } from '@/lib/request-origin'
import { createClient } from '@/lib/supabase/server'

const OTP_TYPES: EmailOtpType[] = [
  'email',
  'magiclink',
  'invite',
  'signup',
  'recovery',
  'email_change',
]

/**
 * Destino do link mágico dos emails. Aceita os dois formatos:
 *  - `?token_hash=…&type=email` — templates próprios (supabase/templates/, com código);
 *  - `?code=…` — template por defeito do Supabase ({{ .ConfirmationURL }}): o link passa
 *    pelo /auth/v1/verify do Supabase e volta com um código PKCE, trocado aqui pela sessão
 *    (o "code verifier" ficou num cookie quando o email foi pedido, no mesmo browser).
 * Funciona em qualquer host (o proxy deixa passar /auth/confirm), por isso a sessão
 * fica no domínio onde o utilizador pediu o acesso.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const tokenHash = searchParams.get('token_hash')
  const code = searchParams.get('code')
  const type = searchParams.get('type') as EmailOtpType | null
  // `next` no URL (links de acesso criados no Studio) ou no cookie (login normal).
  const next = safeNext(
    searchParams.get('next') ?? request.cookies.get(AUTH_NEXT_COOKIE)?.value,
    '/studio',
  )
  const origin = originFromHeaders(request.headers)

  let ok = false
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    ok = !error
  } else if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    ok = !error
  }

  if (ok) {
    const response = NextResponse.redirect(new URL(next, origin))
    response.cookies.delete(AUTH_NEXT_COOKIE)
    return response
  }

  const login = new URL(loginPathFor(next), origin)
  login.searchParams.set('next', next)
  login.searchParams.set('error', 'link')
  return NextResponse.redirect(login)
}
