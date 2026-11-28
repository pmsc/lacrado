import { NextResponse, type NextRequest } from 'next/server'

import { loginPathFor, safeNext } from '@/lib/auth/paths'
import { originFromHeaders } from '@/lib/request-origin'
import { createClient } from '@/lib/supabase/server'

/** Termina a sessão (POST, para não poder ser disparado por um simples link). */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null)
  const next = safeNext(form?.get('next'), '/studio')

  const supabase = await createClient()
  await supabase.auth.signOut()

  return NextResponse.redirect(new URL(loginPathFor(next), originFromHeaders(request.headers)), {
    status: 303,
  })
}
