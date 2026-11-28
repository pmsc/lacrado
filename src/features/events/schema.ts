import { z } from 'zod'

import { localizedSchema } from '@/lib/i18n/localized'
import { themeOverridesSchema, themeTokensSchema } from '@/features/themes/schema'

/**
 * Forma do JSON devolvido por `public.get_public_event` (ver a migration
 * *_public_api.sql). Validado na leitura: dados estranhos na BD nunca chegam à
 * página sem passar por aqui.
 */

const publicFormSchema = z.object({
  id: z.uuid(),
  key: z.string(),
  kind: z.string(),
  title: localizedSchema.catch({}),
  schema: z.unknown(),
  opens_at: z.string().nullable(),
  closes_at: z.string().nullable(),
  capacity: z.number().nullable(),
})

export const lockedEventSchema = z.object({
  slug: z.string(),
  locked: z.literal(true),
  locales: z.array(z.string()).min(1),
  default_locale: z.string(),
})

export const unlockedEventSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  locked: z.literal(false),
  status: z.enum(['published', 'closed']),
  event_type: z.string().nullable(),
  theme: z.object({ slug: z.string(), tokens: themeTokensSchema }).nullable().catch(null),
  theme_overrides: themeOverridesSchema.catch({}),
  details: z.record(z.string(), z.unknown()),
  /** Validado bloco a bloco pelo renderer (um bloco inválido não derruba a página). */
  blocks: z.array(z.unknown()),
  features: z.record(z.string(), z.unknown()),
  locales: z.array(z.string()).min(1),
  default_locale: z.string(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  timezone: z.string(),
  rsvp_deadline: z.string().nullable(),
  has_password: z.boolean(),
  forms: z.array(publicFormSchema),
})

export const publicEventSchema = z.discriminatedUnion('locked', [
  lockedEventSchema,
  unlockedEventSchema,
])

export type LockedEvent = z.infer<typeof lockedEventSchema>
export type PublicEvent = z.infer<typeof unlockedEventSchema>
export type PublicEventResult = z.infer<typeof publicEventSchema>
export type PublicForm = z.infer<typeof publicFormSchema>

/** Tag de cache de um convite: o Studio invalida-a ao publicar alterações. */
export function eventCacheTag(slug: string) {
  return `event:${slug}`
}
