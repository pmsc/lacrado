import { runReminders } from '@/features/guests/reminders'
import { cronAuthorized } from '@/features/jobs/auth'
import { runDigest } from '@/features/jobs/digest'
import { runDomainJobs } from '@/features/jobs/domains'
import { runRetention } from '@/features/jobs/retention'

/**
 * Tarefa diária única (vercel.json): resumo aos anfitriões, domínios, lembretes aos
 * convidados e retenção RGPD. Uma falha numa parte não impede as outras.
 * `Authorization: Bearer $CRON_SECRET`.
 */
export const maxDuration = 300

const JOBS = {
  digest: runDigest,
  domains: runDomainJobs,
  reminders: runReminders,
  retention: () => runRetention(),
} as const

export async function GET(request: Request) {
  if (!cronAuthorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401 })
  const result: Record<string, unknown> = {}
  for (const [name, job] of Object.entries(JOBS)) {
    try {
      result[name] = await job()
    } catch (error) {
      console.error(`[cron/daily] ${name} falhou`, error)
      result[name] = { error: error instanceof Error ? error.message : String(error) }
    }
  }
  return Response.json(result)
}
