import { z } from 'zod'

/**
 * Feature flags por convite. Valor efetivo = defaults ← features do pacote ← extras
 * avulsos do convite (events.features). Toda a app pergunta aqui, nunca ao nome do
 * pacote: `if (features.pdf_export)` e não `if (pkg === 'premium')`.
 */
const flag = z.boolean()

export const featuresSchema = z.object({
  /** Nº máximo de línguas do convite; null = ilimitadas. */
  max_locales: z.number().int().positive().nullable(),
  theme_level: z.enum(['single', 'all', 'custom']),
  section_level: z.enum(['essential', 'all', 'custom']),
  custom_sections: flag,
  custom_rsvp: flag,
  multiple_forms: flag,
  excel_export: flag,
  pdf_export: flag,
  admin_edit: flag,
  stats: flag,
  email_notifications: flag,
  daily_digest: flag,
  multiple_hosts: flag,
  guest_links: flag,
  open_tracking: flag,
  reminders: flag,
  guest_import: flag,
  guest_groups: flag,
  countdown: flag,
  calendar: flag,
  save_the_date: flag,
  seal_animation: flag,
  music: flag,
  post_event_gallery: flag,
  custom_domain: flag,
})

export type Features = z.infer<typeof featuresSchema>
export type FeatureKey = keyof Features

/** Sem pacote: o mínimo (igual ao Essencial). */
export const DEFAULT_FEATURES: Features = {
  max_locales: 1,
  theme_level: 'single',
  section_level: 'essential',
  custom_sections: false,
  custom_rsvp: false,
  multiple_forms: false,
  excel_export: true,
  pdf_export: false,
  admin_edit: false,
  stats: false,
  email_notifications: false,
  daily_digest: false,
  multiple_hosts: false,
  guest_links: false,
  open_tracking: false,
  reminders: false,
  guest_import: false,
  guest_groups: false,
  countdown: false,
  calendar: false,
  save_the_date: false,
  seal_animation: false,
  music: false,
  post_event_gallery: false,
  custom_domain: false,
}

const partialFeatures = featuresSchema.partial()

/**
 * Calcula as features efetivas de um convite. Chaves desconhecidas ou com tipo
 * errado (dados antigos/JSON mal escrito) são ignoradas em vez de rebentar a página.
 */
export function getEventFeatures(packageFeatures: unknown, eventFeatures: unknown): Features {
  return { ...DEFAULT_FEATURES, ...clean(packageFeatures), ...clean(eventFeatures) }
}

function clean(value: unknown): Partial<Features> {
  if (!value || typeof value !== 'object') return {}
  const out: Partial<Features> = {}
  for (const [key, v] of Object.entries(value)) {
    if (!(key in featuresSchema.shape)) continue
    const parsed = partialFeatures.safeParse({ [key]: v })
    if (parsed.success) Object.assign(out, parsed.data)
  }
  return out
}

export function hasFeature(features: Features, key: FeatureKey): boolean {
  const value = features[key]
  return typeof value === 'boolean' ? value : value !== null && value !== undefined
}
