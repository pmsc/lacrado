/**
 * Resolução "domínio personalizado → convite", usada pelo proxy em cada pedido a um
 * host que não é da plataforma. Chama a RPC pública `resolve_custom_domain` com a
 * chave pública (só devolve o slug de domínios ativos de convites publicados) e guarda
 * o resultado em memória por instância: 60 s quando existe, 30 s quando não existe.
 */

export type CustomDomainMatch = { slug: string; redirectTo: string | null }

type Entry = { value: CustomDomainMatch | null; expires: number }

export const FOUND_TTL_MS = 60_000
export const MISSING_TTL_MS = 30_000
const MAX_ENTRIES = 500

export function createCustomDomainResolver(
  fetcher: (host: string) => Promise<CustomDomainMatch | null>,
  now: () => number = Date.now,
) {
  const cache = new Map<string, Entry>()
  const inflight = new Map<string, Promise<CustomDomainMatch | null>>()

  return async function resolve(host: string): Promise<CustomDomainMatch | null> {
    const key = host.toLowerCase()
    const hit = cache.get(key)
    if (hit && hit.expires > now()) return hit.value
    let pending = inflight.get(key)
    if (!pending) {
      pending = fetcher(key)
        .then((value) => {
          if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!)
          cache.set(key, { value, expires: now() + (value ? FOUND_TTL_MS : MISSING_TTL_MS) })
          return value
        })
        // Erro (ex.: BD em baixo): não guarda em cache, para tentar de novo no pedido seguinte.
        .catch(() => hit?.value ?? null)
        .finally(() => inflight.delete(key))
      inflight.set(key, pending)
    }
    return pending
  }
}

/** Chamada à RPC pelo PostgREST do Supabase, com a chave pública. */
export function rpcFetcher(supabaseUrl: string, publicKey: string) {
  return async (host: string): Promise<CustomDomainMatch | null> => {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/resolve_custom_domain`, {
      method: 'POST',
      headers: { apikey: publicKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_host: host }),
      signal: AbortSignal.timeout(3000),
      cache: 'no-store',
    })
    if (!res.ok) throw new Error(`resolve_custom_domain: http_${res.status}`)
    const data = (await res.json()) as { slug?: string; redirect_to?: string | null } | null
    return data?.slug ? { slug: data.slug, redirectTo: data.redirect_to ?? null } : null
  }
}
