import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!url || !publishableKey || !secretKey) {
  throw new Error(
    'Defina NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY',
  )
}
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  throw new Error(`Os testes de integração só correm contra o Supabase LOCAL (recebido: ${url})`)
}

const options = { auth: { persistSession: false, autoRefreshToken: false } }

export const SEED_PASSWORD = 'lacrado-dev-123'

export function anonClient(): SupabaseClient<Database> {
  return createClient<Database>(url, publishableKey, options)
}

export function serviceClient(): SupabaseClient<Database> {
  return createClient<Database>(url, secretKey, options)
}

/** Cliente com sessão real (JWT do Supabase Auth) de um utilizador do seed. */
export async function userClient(email: string): Promise<SupabaseClient<Database>> {
  const client = createClient<Database>(url, publishableKey, options)
  const { error } = await client.auth.signInWithPassword({ email, password: SEED_PASSWORD })
  if (error) throw new Error(`Login de ${email} falhou: ${error.message}`)
  return client
}

export const EVENT_A = '10000000-0000-4000-a000-00000000000a'
export const EVENT_B = '10000000-0000-4000-a000-00000000000b'
export const FORM_B = '20000000-0000-4000-a000-00000000000b'
