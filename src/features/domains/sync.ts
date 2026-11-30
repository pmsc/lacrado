import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'

import type { Database } from '@/types/database'
import { VercelApiError, type VercelDomains } from '@/lib/vercel/domains-api'

import type { StoredVercel } from './data'
import { statusFromVercel, type DomainStatus } from './logic'

type Client = SupabaseClient<Database>

function errorOf(error: unknown) {
  if (error instanceof VercelApiError) return { code: error.code, message: error.message }
  return { code: 'network', message: error instanceof Error ? error.message : String(error) }
}

/**
 * Pede à Vercel o estado atual de um domínio (verificação + DNS) e grava-o.
 * Usado pelo botão "Verificar agora" do Studio e pela tarefa diária.
 */
export async function syncDomain(
  supabase: Client,
  row: { id: string; domain: string; status: DomainStatus; verified_at?: string | null },
  vercel: VercelDomains,
): Promise<DomainStatus> {
  const stored: StoredVercel = {}
  let status: DomainStatus
  try {
    let project = await vercel.getProjectDomain(row.domain)
    if (!project.verified) {
      // Tenta verificar (TXT); a Vercel responde 400 enquanto o registo não existir.
      project = await vercel.verifyProjectDomain(row.domain).catch(() => project)
    }
    const config = await vercel.getDomainConfig(row.domain).catch(() => null)
    stored.project = project
    stored.config = config
    stored.error = null
    status = statusFromVercel(project, config)
  } catch (error) {
    stored.error = errorOf(error)
    // Domínio que deixou de existir no projeto da Vercel: erro, para o owner voltar a adicionar.
    status = 'error'
  }
  const now = new Date().toISOString()
  await supabase
    .from('event_domains')
    .update({
      status,
      vercel: stored as never,
      verification: (stored.project?.verification ?? []) as never,
      last_checked_at: now,
      ...(status === 'active' && row.status !== 'active' ? { verified_at: now } : {}),
    })
    .eq('id', row.id)
  return status
}

/** Adiciona o domínio ao projeto da Vercel e devolve o erro, se houver (já existente = ok). */
export async function addToVercel(vercel: VercelDomains, domain: string, redirect?: string) {
  try {
    await vercel.addProjectDomain(domain, redirect ? { redirect } : {})
    return null
  } catch (error) {
    // 409: o domínio já está atribuído. Se for a este projeto (ex.: removido no Studio e
    // adicionado de novo), continua; se for a outro projeto/conta, é erro.
    if (error instanceof VercelApiError && error.status === 409) {
      const mine = await vercel.getProjectDomain(domain).then(
        () => true,
        () => false,
      )
      if (mine) return null
    }
    return errorOf(error)
  }
}
