import 'server-only'

import { serverEnv } from '@/lib/env/server'

import { createVercelDomains, type VercelDomains } from './domains-api'

/** Cliente da Vercel a partir das variáveis de ambiente, ou `null` se não estiver configurado. */
export function vercelDomains(): VercelDomains | null {
  const env = serverEnv()
  if (!env.VERCEL_API_TOKEN || !env.VERCEL_PROJECT_ID) return null
  return createVercelDomains({
    token: env.VERCEL_API_TOKEN,
    projectId: env.VERCEL_PROJECT_ID,
    teamId: env.VERCEL_TEAM_ID,
    baseUrl: env.VERCEL_API_URL,
  })
}
