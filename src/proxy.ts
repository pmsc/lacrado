import { NextResponse, type NextRequest } from 'next/server'
import createIntlMiddleware from 'next-intl/middleware'

import { routing } from '@/i18n/routing'
import { loginUrl, SIGN_OUT_PATH } from '@/lib/auth/paths'
import { clientEnv } from '@/lib/env/client'
import { BASE_PATH_HEADER, resolveRequest } from '@/lib/hosts'
import { forbiddenPage, notFoundPage } from '@/lib/http-pages'
import { carrySession, updateSession, type ProxySession } from '@/lib/supabase/proxy'

/**
 * Proxy (antigo "middleware" — renomeado no Next.js 16). Corre antes de cada pedido:
 *  1. resolve o host → marketing/Studio, convite (subdomínio ou /c/<slug>) ou 404;
 *  2. nas áreas autenticadas (/studio, /admin do convite) renova a sessão e devolve
 *     logo o redirect para o login ou um 403 (com o status HTTP certo);
 *  3. aplica o routing de línguas (next-intl) às páginas de marketing.
 *
 * O proxy não é a única barreira: as páginas e Server Actions protegidas voltam a
 * verificar a sessão e as permissões (src/lib/auth/guards.ts), e o RLS protege os dados.
 */

const intl = createIntlMiddleware(routing)

const hostConfig = {
  rootDomain: clientEnv.NEXT_PUBLIC_ROOT_DOMAIN,
  extraRootHosts: [new URL(clientEnv.NEXT_PUBLIC_SITE_URL).host],
}

function startsWithSegment(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

function toLogin(request: NextRequest, session: ProxySession) {
  const { pathname, search } = request.nextUrl
  const target = new URL(loginUrl(pathname + search), request.url)
  return carrySession(session.response(), NextResponse.redirect(target))
}

function forbidden(request: NextRequest, session: ProxySession) {
  const { pathname, search } = request.nextUrl
  return carrySession(session.response(), forbiddenPage(SIGN_OUT_PATH, pathname + search))
}

export async function proxy(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  const { pathname } = request.nextUrl
  const resolution = resolveRequest(host, pathname, hostConfig)

  switch (resolution.type) {
    case 'not-found':
    case 'custom-domain': // Fase 6: procurar o domínio em event_domains.
      return notFoundPage()

    case 'site': {
      const url = request.nextUrl.clone()
      url.pathname = resolution.pathname
      const rewrite = (req: NextRequest) => {
        const headers = new Headers(req.headers)
        headers.set(BASE_PATH_HEADER, resolution.basePath)
        const response = NextResponse.rewrite(url, { request: { headers } })
        // Convites e admin nunca são indexados (além do <meta name="robots">).
        response.headers.set('X-Robots-Tag', 'noindex, nofollow')
        return response
      }

      const adminRoot = `/sites/${resolution.slug}/admin`
      if (!startsWithSegment(resolution.pathname, adminRoot)) return rewrite(request)

      const session = await updateSession(request, rewrite)
      if (startsWithSegment(resolution.pathname, `${adminRoot}/login`)) return session.response()
      if (!session.supabase || !session.userId) return toLogin(request, session)

      // O RLS só devolve o convite a membros e ao owner.
      const { data: event } = await session.supabase
        .from('events')
        .select('id')
        .eq('slug', resolution.slug)
        .maybeSingle()
      if (!event) return forbidden(request, session)
      return session.response()
    }

    case 'root': {
      if (startsWithSegment(pathname, '/studio')) {
        const session = await updateSession(request, (req) => NextResponse.next({ request: req }))
        if (!session.supabase || !session.userId) return toLogin(request, session)
        const { data: isOwner } = await session.supabase.rpc('is_owner')
        if (!isOwner) return forbidden(request, session)
        return session.response()
      }
      if (startsWithSegment(pathname, '/auth')) {
        const session = await updateSession(request, (req) => NextResponse.next({ request: req }))
        return session.response()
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
