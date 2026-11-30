/**
 * Cliente mínimo da Vercel Domains API (só os endpoints que o Studio usa).
 * Campos conforme o OpenAPI oficial (https://openapi.vercel.sh):
 *  - POST   /v10/projects/{id}/domains           → adiciona (opcional `redirect` p/ www → apex)
 *  - GET    /v9/projects/{id}/domains/{domain}   → `verified` + `verification[]` (TXT pedido)
 *  - POST   /v9/projects/{id}/domains/{domain}/verify
 *  - DELETE /v9/projects/{id}/domains/{domain}
 *  - GET    /v6/domains/{domain}/config          → `misconfigured` + registos recomendados
 * Sem dependências do Next: recebe a configuração e o `fetch` (testável).
 */

export type VercelConfig = {
  token: string
  projectId: string
  teamId?: string
  baseUrl?: string
}

export type VerificationRecord = { type: string; domain: string; value: string; reason: string }

export type ProjectDomain = {
  name: string
  apexName: string
  verified: boolean
  verification?: VerificationRecord[]
  redirect?: string | null
}

export type DomainConfig = {
  misconfigured: boolean
  configuredBy?: string | null
  recommendedIPv4?: { rank: number; value: string[] }[]
  recommendedCNAME?: { rank: number; value: string }[]
}

export class VercelApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'VercelApiError'
  }
}

export function createVercelDomains(config: VercelConfig, fetchImpl: typeof fetch = fetch) {
  const base = (config.baseUrl ?? 'https://api.vercel.com').replace(/\/$/, '')
  const project = encodeURIComponent(config.projectId)

  async function call<T>(
    method: string,
    path: string,
    query: Record<string, string> = {},
    body?: unknown,
  ) {
    const url = new URL(base + path)
    if (config.teamId) url.searchParams.set('teamId', config.teamId)
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
    const res = await fetchImpl(url, {
      method,
      headers: {
        Authorization: `Bearer ${config.token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    })
    const text = await res.text()
    const json = text ? (JSON.parse(text) as unknown) : {}
    if (!res.ok) {
      const err = (json as { error?: { code?: string; message?: string } }).error
      throw new VercelApiError(
        res.status,
        err?.code ?? `http_${res.status}`,
        err?.message ?? res.statusText,
      )
    }
    return json as T
  }

  const domainPath = (domain: string) =>
    `/v9/projects/${project}/domains/${encodeURIComponent(domain)}`

  return {
    addProjectDomain: (name: string, opts: { redirect?: string } = {}) =>
      call<ProjectDomain>(
        'POST',
        `/v10/projects/${project}/domains`,
        {},
        {
          name,
          ...(opts.redirect ? { redirect: opts.redirect, redirectStatusCode: 308 } : {}),
        },
      ),
    getProjectDomain: (domain: string) => call<ProjectDomain>('GET', domainPath(domain)),
    verifyProjectDomain: (domain: string) =>
      call<ProjectDomain>('POST', `${domainPath(domain)}/verify`),
    removeProjectDomain: (domain: string) => call<object>('DELETE', domainPath(domain)),
    getDomainConfig: (domain: string) =>
      call<DomainConfig>('GET', `/v6/domains/${encodeURIComponent(domain)}/config`, {
        projectIdOrName: config.projectId,
      }),
  }
}

export type VercelDomains = ReturnType<typeof createVercelDomains>
