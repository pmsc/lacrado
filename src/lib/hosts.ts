import { isValidSlug } from './reserved-slugs'

/**
 * Resolução de host → superfície da aplicação. Função pura (testada em
 * tests/unit/hosts.test.ts) usada pelo `src/proxy.ts`.
 *
 * - Host principal (domínio raiz, www, *.vercel.app, localhost, host do SITE_URL)
 *   → marketing, /studio, /auth. `/c/<slug>/…` é o fallback por caminho do convite.
 * - `<slug>.<domínio raiz>` → convite (`/sites/<slug>/…`).
 * - Outro host → domínio personalizado (Fase 6); por agora 404.
 */

export type HostConfig = {
  /** Domínio raiz dos convites, ex. `rsvpstudio.app` ou `localhost:3000`. */
  rootDomain: string
  /** Hosts extra a tratar como principais (ex.: o host de NEXT_PUBLIC_SITE_URL). */
  extraRootHosts?: string[]
}

export type Resolution =
  /** Seguir normalmente (rotas do domínio principal). */
  | { type: 'root' }
  /** Reescrever internamente para a página do convite. */
  | { type: 'site'; slug: string; pathname: string; basePath: string }
  /** Domínio personalizado — ainda não suportado (Fase 6). */
  | { type: 'custom-domain'; host: string }
  | { type: 'not-found' }

/** Caminhos servidos tal como estão em qualquer host (callback de auth, API). */
const SHARED_PREFIXES = ['/api/', '/auth/confirm', '/auth/signout']

export const SITES_PREFIX = '/sites'
/** Header interno com o prefixo dos links do convite ('' no subdomínio, '/c/<slug>' no fallback). */
export const BASE_PATH_HEADER = 'x-lacrado-base-path'
export const PATH_FALLBACK_PREFIX = '/c'

export function normalizeHost(host: string) {
  return host.trim().toLowerCase().replace(/\.$/, '')
}

function stripPort(host: string) {
  return host.replace(/:\d+$/, '')
}

function isLocalHost(hostname: string) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
}

function startsWithSegment(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/** Línguas que um convite pode ter no caminho; sem língua no caminho = `pt`. */
export const SITE_PATH_LOCALES = ['pt', 'en'] as const
export const DEFAULT_SITE_PATH_LOCALE = 'pt'

/**
 * Caminho interno de um convite. O admin fica em `/sites/<slug>/admin…`; as páginas
 * públicas levam sempre a língua: `/` → `/sites/<slug>/pt`, `/en/…` → `/sites/<slug>/en/…`.
 */
export function sitePath(slug: string, rest: string) {
  const path = rest === '/' ? '' : rest.replace(/\/+$/, '')
  const first = path.split('/')[1] ?? ''
  const isLocale = (SITE_PATH_LOCALES as readonly string[]).includes(first)
  if (first === 'admin' || isLocale) return `${SITES_PREFIX}/${slug}${path}`
  return `${SITES_PREFIX}/${slug}/${DEFAULT_SITE_PATH_LOCALE}${path}`
}

export function resolveRequest(rawHost: string, pathname: string, config: HostConfig): Resolution {
  const host = normalizeHost(rawHost)
  const hostname = stripPort(host)
  const rootDomain = normalizeHost(config.rootDomain)
  const rootHostname = stripPort(rootDomain)

  // As rotas internas dos convites nunca são acessíveis diretamente.
  if (startsWithSegment(pathname, SITES_PREFIX)) return { type: 'not-found' }

  if (SHARED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return { type: 'root' }
  }

  // 1) Subdomínio do domínio raiz → convite.
  //    Compara-se sem porta para que `slug.localhost:3000` funcione em dev.
  if (hostname.endsWith(`.${rootHostname}`)) {
    const sub = hostname.slice(0, -(rootHostname.length + 1))
    if (sub === 'www') return { type: 'root' }
    if (sub.includes('.') || !isValidSlug(sub)) return { type: 'not-found' }
    return { type: 'site', slug: sub, pathname: sitePath(sub, pathname), basePath: '' }
  }

  // 2) Host principal.
  const extraRoots = (config.extraRootHosts ?? []).map((h) => stripPort(normalizeHost(h)))
  const isRoot =
    hostname === rootHostname ||
    isLocalHost(hostname) ||
    hostname.endsWith('.vercel.app') ||
    extraRoots.includes(hostname)

  if (isRoot) {
    if (startsWithSegment(pathname, PATH_FALLBACK_PREFIX)) {
      const [, , slug = '', ...rest] = pathname.split('/')
      if (!isValidSlug(slug)) return { type: 'not-found' }
      const restPath = `/${rest.join('/')}`
      return {
        type: 'site',
        slug,
        pathname: sitePath(slug, restPath),
        basePath: `${PATH_FALLBACK_PREFIX}/${slug}`,
      }
    }
    return { type: 'root' }
  }

  // 3) Qualquer outro host: domínio personalizado (Fase 6).
  return { type: 'custom-domain', host: hostname }
}

/** Constrói o URL público de um convite (subdomínio, ou fallback por caminho). */
export function siteUrl(
  slug: string,
  opts: { rootDomain: string; siteUrl: string; useSubdomain: boolean },
) {
  if (opts.useSubdomain) {
    const protocol = new URL(opts.siteUrl).protocol
    return `${protocol}//${slug}.${opts.rootDomain}`
  }
  return `${opts.siteUrl.replace(/\/$/, '')}${PATH_FALLBACK_PREFIX}/${slug}`
}
