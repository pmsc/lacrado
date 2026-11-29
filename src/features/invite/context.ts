import { getTranslations } from 'next-intl/server'

import type { BlockContext } from '@/features/blocks/context'
import { allowedLocales } from '@/features/blocks/gating'
import { resolveText } from '@/features/blocks/values'
import type { PublicEvent } from '@/features/events/schema'
import { resolveThemeTokens, type ThemeTokens } from '@/features/themes/schema'
import { routing, type Locale } from '@/i18n/routing'
import { getEventFeatures } from '@/lib/features'

/** Tema de recurso (direção de marca A) para convites sem tema válido. */
export const FALLBACK_TOKENS: ThemeTokens = {
  colors: {
    background: '#F6F0E4',
    surface: '#FFFCF6',
    text: '#23201D',
    muted: '#6A6058',
    primary: '#8E1F2F',
    accent: '#C9A76B',
  },
  fonts: { heading: 'Cormorant Garamond', body: 'Inter' },
  radius: 'md',
  buttonStyle: 'pill',
  ornament: 'seal',
  texture: 'paper',
  motion: { entrance: 'rise', envelope: 'seal' },
}

/** Língua da interface (textos fixos) para a língua do convite; fora de pt/en usa en. */
export function uiLocale(locale: string): Locale {
  return (routing.locales as readonly string[]).includes(locale) ? (locale as Locale) : 'en'
}

type LocaleInfo = Pick<PublicEvent, 'locales' | 'default_locale'> & { features?: unknown }

/** Línguas que o convite mostra, dentro do limite do pacote (`max_locales`). */
export function inviteLocales(event: LocaleInfo) {
  return allowedLocales(event.locales, event.default_locale, getEventFeatures(event.features, {}))
}

/**
 * Língua efetiva: a pedida no caminho, se o convite a tiver. O caminho sem língua
 * corresponde a `pt`; num convite sem PT mostra-se a língua por defeito do convite.
 * Devolve null para uma língua que o convite não tem (→ 404).
 */
export function effectiveLocale(event: LocaleInfo, requested: string) {
  const locales = inviteLocales(event)
  if (locales.includes(requested)) return requested
  if (requested === routing.defaultLocale) return event.default_locale
  return null
}

export async function buildBlockContext(event: PublicEvent, locale: string): Promise<BlockContext> {
  const t = await getTranslations({ locale: uiLocale(locale), namespace: 'invite' })
  return {
    event,
    locale,
    tokens: resolveThemeTokens(event.theme?.tokens ?? FALLBACK_TOKENS, event.theme_overrides),
    features: getEventFeatures(event.features, {}),
    locales: inviteLocales(event),
    t,
    text: (value) => resolveText(value, locale, event.default_locale),
    apiBase: '/api',
  }
}
