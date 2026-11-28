import { defineRouting } from 'next-intl/routing'

/**
 * Línguas da interface (marketing e admin do cliente).
 * PT-PT é a língua por defeito e não leva prefixo (`/`); inglês fica em `/en`.
 * A deteção automática pela língua do browser está desligada: o mercado é Portugal
 * e assim o HTML de cada URL é sempre o mesmo (melhor cache e SEO).
 */
export const routing = defineRouting({
  locales: ['pt', 'en'],
  defaultLocale: 'pt',
  localePrefix: 'as-needed',
  localeDetection: false,
})

export type Locale = (typeof routing.locales)[number]

/** Código BCP 47 para o atributo `lang` do HTML. */
export const htmlLang: Record<Locale, string> = { pt: 'pt-PT', en: 'en' }
