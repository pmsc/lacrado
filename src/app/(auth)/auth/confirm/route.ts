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
 * Destino do link mágico dos emails: `/auth/confirm?token_hash=…&type=email`.
 * Funciona em qualquer host (o proxy deixa passar /auth/confirm), por isso a sessão
 * fica no domínio onde o utilizador pediu o acesso.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const next = safeNext(request.cookies.get(AUTH_NEXT_COOKIE)?.value, '/studio')
  const origin = originFromHeaders(request.headers)

  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
    if (!error) {
      const response = NextResponse.redirect(new URL(next, origin))
      response.cookies.delete(AUTH_NEXT_COOKIE)
      return response
    }
  }

  const login = new URL(loginPathFor(next), origin)
  login.searchParams.set('next', next)
  login.searchParams.set('error', 'link')
  return NextResponse.redirect(login)
}
