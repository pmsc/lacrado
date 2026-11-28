import 'server-only'

import { clientEnv } from '@/lib/env/client'

import { classifyPublicKey, type PublicKeyKind } from './key-kind'

export type ServiceStatus = 'ok' | 'error'

export type SupabaseHealth = {
  status: ServiceStatus
  /** Host do projeto (já é público: vai no JavaScript do browser). */
  host: string
  keyKind: PublicKeyKind
  /** Motivo da falha, sem dados sensíveis: `http_401: Invalid API key`, `timeout`, `ENOTFOUND`… */
  detail?: string
}

function describeError(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') return 'timeout'
    const code = (error.cause as { code?: string } | undefined)?.code
    return code ?? error.message.slice(0, 120)
  }
  return 'unknown_error'
}

/**
 * Verifica se o projeto Supabase responde com o URL e a chave pública configurados.
 * Usa o endpoint de saúde do Auth, que não depende de nenhuma tabela.
 */
export async function checkSupabase(): Promise<SupabaseHealth> {
  const url = clientEnv.NEXT_PUBLIC_SUPABASE_URL
  const key = clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const base = { host: new URL(url).host, keyKind: classifyPublicKey(key) }

  try {
    const res = await fetch(`${url}/auth/v1/health`, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    })
    if (res.ok) return { ...base, status: 'ok' }
    const body = await res.text().catch(() => '')
    let message = ''
    try {
      const json = JSON.parse(body) as { message?: string; msg?: string; error?: string }
      message = json.message ?? json.msg ?? json.error ?? ''
    } catch {
      message = body
    }
    return {
      ...base,
      status: 'error',
      detail: `http_${res.status}${message ? `: ${message.slice(0, 120)}` : ''}`,
    }
  } catch (error) {
    return { ...base, status: 'error', detail: describeError(error) }
  }
}
