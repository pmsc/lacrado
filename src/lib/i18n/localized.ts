import { z } from 'zod'

/** Código de língua ISO 639-1 (ex.: `pt`, `en`). */
export const localeCodeSchema = z.string().regex(/^[a-z]{2}$/)

/**
 * Texto traduzível guardado na BD: `{ "pt": "Olá", "en": "Hello" }`.
 * Os convites podem ter mais línguas do que a interface (pacote Exclusivo).
 */
export const localizedSchema = z.record(localeCodeSchema, z.string())
export type Localized = z.infer<typeof localizedSchema>

/** Escolhe a tradução: língua pedida → língua por defeito → primeira disponível. */
export function pickLocalized(
  value: Localized | undefined,
  locale: string,
  fallback = 'pt',
): string {
  if (!value) return ''
  return value[locale] ?? value[fallback] ?? Object.values(value)[0] ?? ''
}
