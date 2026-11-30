import { cronAuthorized } from '@/features/jobs/auth'
import { runDigest } from '@/features/jobs/digest'

/** Resumo diário (também incluído em /api/cron/daily). `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401 })
  return Response.json({ ok: true, report: await runDigest() })
}
