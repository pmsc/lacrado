import { z } from 'zod'

/**
 * Tipos de bloco (secções da página do convite). O componente, o schema de props e
 * a definição dos campos do editor de cada bloco chegam na Fase 2.
 */
export const BLOCK_TYPES = [
  'hero',
  'envelope',
  'countdown',
  'story',
  'schedule',
  'venue',
  'dress_code',
  'accommodation',
  'gifts',
  'gallery',
  'faq',
  'contacts',
  'form',
  'calendar',
  'text',
  'people',
  'info',
  'footer',
] as const

export type BlockType = (typeof BLOCK_TYPES)[number]

/** Bloco num preset de tipo de evento (event_types.default_blocks): ainda sem id. */
export const blockTemplateSchema = z.object({
  type: z.enum(BLOCK_TYPES),
  visible: z.boolean().default(true),
  props: z.record(z.string(), z.unknown()).default({}),
})

/** Bloco num convite (events.blocks): tem id estável para reordenar/editar. */
export const blockInstanceSchema = blockTemplateSchema.extend({
  id: z.string().min(1),
})

export type BlockTemplate = z.infer<typeof blockTemplateSchema>
export type BlockInstance = z.infer<typeof blockInstanceSchema>

export const blockTemplatesSchema = z.array(blockTemplateSchema)
export const blockInstancesSchema = z.array(blockInstanceSchema)
