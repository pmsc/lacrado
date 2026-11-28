import { NextResponse, type NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'

import { clientEnv } from '@/lib/env/client'
import { BASE_PATH_HEADER, resolveRequest } from '@/lib/hosts'
import { updateSession } from '@/lib/supabase/proxy'
import { routing } from '@/i18n/routing'

/**
 * Proxy (antigo "middleware" — renomeado no Next.js 16). Corre antes de cada pedido:
 *  1. resolve o host → marketing/Studio, convite (subdomínio ou /c/<slug>) ou 404;
 *  2. renova a sessão Supabase só onde há áreas autenticadas (/studio, /auth, /admin);
 *  3. aplica o routing de línguas (next-intl) às páginas de marketing.
 *
 * Nota: o proxy não é a única barreira de segurança — cada página/ação protegida
 * verifica de novo a sessão e as permissões no servidor.
 */

const intl = createIntlMiddleware(routing)

const hostConfig = {
  rootDomain: clientEnv.NEXT_PUBLIC_ROOT_DOMAIN,
  extraRootHosts: [new URL(clientEnv.NEXT_PUBLIC_SITE_URL).host],
}

function startsWithSegment(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function notFound() {
  return new NextResponse(
    '<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>404 · Lacrado</title></head><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#222"><main style="text-align:center;padding:2rem"><h1 style="font-weight:500">Página não encontrada</h1><p>Este endereço não existe. · This address does not exist.</p></main></body></html>',
    { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } },
  )
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const { pathname } = request.nextUrl
  const resolution = resolveRequest(host, pathname, hostConfig)

  switch (resolution.type) {
    case 'not-found':
    case 'custom-domain': // Fase 6: procurar o domínio em event_domains.
      return notFound()

    case 'site': {
      const url = request.nextUrl.clone()
      url.pathname = resolution.pathname
      const rewrite = (req: NextRequest) => {
        const headers = new Headers(req.headers)
        headers.set(BASE_PATH_HEADER, resolution.basePath)
        return NextResponse.rewrite(url, { request: { headers } })
      }
      const isAdmin = startsWithSegment(resolution.pathname, `/sites/${resolution.slug}/admin`)
      return isAdmin ? updateSession(request, rewrite) : rewrite(request)
    }

    case 'root': {
      if (startsWithSegment(pathname, '/studio') || startsWithSegment(pathname, '/auth')) {
        return updateSession(request, (req) => NextResponse.next({ request: req }))
      }
      if (startsWithSegment(pathname, '/api')) return NextResponse.next()
      return intl(request)
    }
  }
}

export const config = {
  matcher: [
    // Tudo exceto assets internos e ficheiros estáticos comuns.
    // (`.ics` e outros ficheiros dos convites passam pelo proxy de propósito.)
    '/((?!_next/static|_next/image|_vercel|favicon\\.ico|.*\\.(?:svg|png|jpe?g|gif|webp|avif|ico|css|js|map|txt|xml|woff2?)$).*)',
  ],
}
