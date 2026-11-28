import { connection } from 'next/server'

import { checkSupabase } from '@/lib/health/supabase'

/** GET /api/health — estado da app e da ligação ao Supabase (para monitorização). */
export async function GET() {
  await connection()
  const supabase = await checkSupabase()
  return Response.json(
    { app: 'ok', supabase },
    { status: supabase === 'ok' ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  )
}
