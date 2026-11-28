/** Cookie (httpOnly, curto) com o destino depois do login por link mágico. */
export const AUTH_NEXT_COOKIE = 'lacrado_auth_next'

export const STUDIO_LOGIN_PATH = '/auth/login'
export const SIGN_OUT_PATH = '/auth/signout'

/**
 * Aceita só caminhos relativos do próprio site (evita open redirects:
 * `//evil.com`, `https://…`, `/\evil`).
 */
export function safeNext(value: unknown, fallback = '/'): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2000) return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  try {
    const url = new URL(value, 'http://x')
    if (url.origin !== 'http://x') return fallback
    return url.pathname + url.search + url.hash
  } catch {
    return fallback
  }
}

/**
 * Página de login adequada a um destino: o admin de um convite tem o seu próprio
 * login (`…/admin/login`, no mesmo host do convite); o resto usa o login do Studio.
 */
export function loginPathFor(next: string): string {
  const match = next.match(/^(.*?\/admin)(?:\/|$|\?)/)
  return match ? `${match[1]}/login` : STUDIO_LOGIN_PATH
}

/** URL da página de login com o destino em `?next=`. */
export function loginUrl(next: string): string {
  return `${loginPathFor(next)}?next=${encodeURIComponent(next)}`
}
