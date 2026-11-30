import { cronAuthorized } from '@/features/jobs/auth'
import { runDomainJobs } from '@/features/jobs/domains'

/** Domínios (também incluído em /api/cron/daily). `Authorization: Bearer $CRON_SECRET`. */
export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401 })
  return Response.json(await runDomainJobs())
}
