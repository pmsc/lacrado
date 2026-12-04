import { clientEnv } from '@/lib/env/client'

import { siteUrl } from './hosts'

/**
 * URL público de um convite. Usa o subdomínio (`slug.rsvpstudio.app`) só quando o site
 * principal está no domínio raiz; até lá (vercel.app, localhost) usa `/c/<slug>`.
 */
export function inviteBaseUrl(slug: string) {
  const root = clientEnv.NEXT_PUBLIC_ROOT_DOMAIN
  const site = clientEnv.NEXT_PUBLIC_SITE_URL
  const siteHost = new URL(site).host
  const useSubdomain =
    !root.startsWith('localhost') &&
    !root.endsWith('vercel.app') &&
    (siteHost === root || siteHost === `www.${root}`)
  return siteUrl(slug, { rootDomain: root, siteUrl: site, useSubdomain })
}

/**
 * URL público preferido de um convite: o domínio personalizado ativo (Fase 6), se
 * existir; senão o endereço da plataforma (`inviteBaseUrl`).
 */
export function publicInviteUrl(slug: string, customDomain?: string | null) {
  return customDomain ? `https://${customDomain}` : inviteBaseUrl(slug)
}
