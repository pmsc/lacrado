/**
 * Subdomínios que nunca podem ser usados como slug de convite.
 * Esta lista é espelhada na BD pela função `public.is_reserved_slug()` (Fase 1):
 * quem alterar uma tem de alterar a outra (há um teste que as compara).
 */
export const RESERVED_SLUGS = [
  'www',
  'app',
  'admin',
  'studio',
  'api',
  'auth',
  'mail',
  'email',
  'smtp',
  'demo',
  'demos',
  'blog',
  'help',
  'ajuda',
  'suporte',
  'support',
  'status',
  'static',
  'assets',
  'cdn',
  'media',
  'img',
  'dev',
  'staging',
  'preview',
  'test',
  'docs',
  'lacrado',
  'convite',
  'convites',
  'c',
  'sites',
  'rsvp',
  'rsvpstudio',
  'rsvp-studio',
] as const

const reserved = new Set<string>(RESERVED_SLUGS)

/** Formato de um slug: minúsculas, dígitos e hífenes; 2–63 caracteres; sem hífen nas pontas. */
export const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])$/

export function isReservedSlug(slug: string) {
  return reserved.has(slug)
}

/** Slug utilizável num convite: formato válido e não reservado. */
export function isValidSlug(slug: string) {
  return SLUG_PATTERN.test(slug) && !isReservedSlug(slug)
}
