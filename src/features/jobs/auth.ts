import 'server-only'

import { serverEnv } from '@/lib/env/server'

/** As tarefas agendadas só correm com `Authorization: Bearer $CRON_SECRET` (a Vercel envia-o). */
export function cronAuthorized(request: Request) {
  const secret = serverEnv().CRON_SECRET
  return Boolean(secret) && request.headers.get('authorization') === `Bearer ${secret}`
}
