/**
 * Origem pública do pedido a partir dos headers (host real: subdomínio do convite,
 * domínio próprio, preview…). `request.url` nos Route Handlers não serve para isto:
 * pode trazer o host interno em vez do host que o browser usou.
 */
export function originFromHeaders(headers: Headers): string {
  const host = headers.get('x-forwarded-host') ?? headers.get('host') ?? 'localhost:3000'
  const isLocal = /^(localhost|127\.0\.0\.1|[^.]+\.localhost)(:\d+)?$/.test(host)
  const proto = headers.get('x-forwarded-proto') ?? (isLocal ? 'http' : 'https')
  return `${proto}://${host}`
}
