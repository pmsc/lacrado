'use client'

import { createBrowserClient } from '@supabase/ssr'

import { clientEnv } from '@/lib/env/client'
import type { Database } from '@/types/database'

/** Cliente Supabase para Client Components. Usa a sessão do utilizador; o RLS aplica-se. */
export function createClient() {
  return createBrowserClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  )
}
