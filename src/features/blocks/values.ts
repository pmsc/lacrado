import { z } from 'zod'

import { localizedSchema, pickLocalized } from '@/lib/i18n/localized'

/**
 * Valores de conteúdo dos convites. Um texto pode ser simples (convite numa só
 * língua) ou traduzido (`{ "pt": "…", "en": "…" }`).
 */
export const textValueSchema = z.union([z.string(), localizedSchema])
export type TextValue = z.infer<typeof textValueSchema>

export function resolveText(value: unknown, locale: string, fallback = 'pt'): string {
  if (typeof value === 'string') return value
  const parsed = localizedSchema.safeParse(value)
  return parsed.success ? pickLocalized(parsed.data, locale, fallback) : ''
}

export const locationSchema = z.object({
  name: z.string().optional(),
  address: z.string().min(1),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  map_url: z.url().optional(),
})
export type Location = z.infer<typeof locationSchema>

/** Lê um campo de `details` com um schema; devolve `undefined` se faltar ou for inválido. */
export function readDetail<T>(details: Record<string, unknown>, key: string, schema: z.ZodType<T>) {
  const parsed = schema.safeParse(details[key])
  return parsed.success ? parsed.data : undefined
}

/** Divide um texto em parágrafos (linhas em branco). */
export function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
}
