import type { Locale } from '@/i18n/routing'

/** Caminho público de uma página do site na língua pedida (PT sem prefixo). */
export function localizedPath(path: string, locale: Locale) {
  const clean = path === '/' ? '' : path
  return locale === 'pt' ? clean || '/' : `/en${clean}`
}

/** Páginas públicas do site (sitemap, Lighthouse, testes). */
export const MARKETING_PAGES = [
  '/',
  '/como-funciona',
  '/temas',
  '/pacotes',
  '/contacto',
  '/privacidade',
  '/termos',
  '/cookies',
] as const

const DISALLOW = ['/studio', '/auth', '/api', '/c/', '/sites']

/**
 * robots.txt: no host principal deixa indexar o site (sem Studio, auth, API nem
 * convites); em qualquer outro host (convites em subdomínio) não deixa indexar nada.
 * As imagens de pré-visualização (`/api/og/`) ficam sempre acessíveis.
 */
export function robotsTxt(isRootHost: boolean, siteUrl: string) {
  if (!isRootHost) return 'User-agent: *\nAllow: /api/og/\nDisallow: /\n'
  return [
    'User-agent: *',
    'Allow: /',
    // Imagens de pré-visualização (redes sociais respeitam o robots.txt).
    'Allow: /api/og/',
    ...DISALLOW.map((p) => `Disallow: ${p}`),
    '',
    `Sitemap: ${siteUrl.replace(/\/$/, '')}/sitemap.xml`,
    '',
  ].join('\n')
}

/** Entradas do sitemap: cada página em PT e EN, com as alternativas hreflang. */
export function sitemapEntries(siteUrl: string) {
  const base = siteUrl.replace(/\/$/, '')
  const url = (path: string, locale: Locale) => {
    const p = localizedPath(path, locale)
    return p === '/' ? base : `${base}${p}`
  }
  return MARKETING_PAGES.flatMap((path) =>
    (['pt', 'en'] as const).map((locale) => ({
      url: url(path, locale),
      changeFrequency: 'monthly' as const,
      priority: path === '/' ? 1 : path === '/pacotes' || path === '/contacto' ? 0.8 : 0.5,
      alternates: { languages: { 'pt-PT': url(path, 'pt'), en: url(path, 'en') } },
    })),
  )
}
