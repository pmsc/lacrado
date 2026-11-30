import { robotsTxt } from '@/features/marketing/seo'
import { clientEnv } from '@/lib/env/client'
import { resolveRequest } from '@/lib/hosts'

/** robots.txt por host (o proxy não trata `.txt`, por isso chega aqui em qualquer host). */
export function GET(request: Request) {
  const host = request.headers.get('host') ?? ''
  const isRoot =
    resolveRequest(host, '/', {
      rootDomain: clientEnv.NEXT_PUBLIC_ROOT_DOMAIN,
      extraRootHosts: [new URL(clientEnv.NEXT_PUBLIC_SITE_URL).host],
    }).type === 'root'
  return new Response(robotsTxt(isRoot, clientEnv.NEXT_PUBLIC_SITE_URL), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
