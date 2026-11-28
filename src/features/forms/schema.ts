import { z } from 'zod'

import { localizedSchema } from '@/lib/i18n/localized'

/**
 * Formato dos campos dinâmicos (formulário do Studio e RSVP dos convidados).
 * Guardado em JSONB: event_types.field_schema, event_types.default_rsvp_schema,
 * event_forms.schema. Convertido em Zod em runtime por `fieldSchemaToZod`.
 */
export const FIELD_TYPES = [
  'text',
  'textarea',
  'richtext',
  'date',
  'time',
  'datetime',
  'number',
  'select',
  'multiselect',
  'checkbox',
  'email',
  'phone',
  'image',
  'gallery',
  'location',
  'url',
  'repeater',
] as const

export type FieldType = (typeof FIELD_TYPES)[number]

export const fieldOptionSchema = z.object({
  value: z.string().min(1),
  label: localizedSchema,
})

const fieldKeySchema = z.string().regex(/^[a-z][a-z0-9_]*$/, 'Chave em snake_case (a-z, 0-9, _)')

export const fieldDefinitionSchema = z
  .object({
    key: fieldKeySchema,
    type: z.enum(FIELD_TYPES),
    label: localizedSchema,
    required: z.boolean().optional(),
    help: localizedSchema.optional(),
    default: z.unknown().optional(),
    options: z.array(fieldOptionSchema).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    /** Só mostra (e valida) o campo quando outro campo tem um certo valor. */
    showIf: z.object({ key: fieldKeySchema, equals: z.unknown() }).optional(),
    /** Subcampos de um `repeater` (ex.: programa = [{hora, momento}]). */
    get fields() {
      return z.array(fieldDefinitionSchema).optional()
    },
  })
  .superRefine((field, ctx) => {
    if ((field.type === 'select' || field.type === 'multiselect') && !field.options?.length) {
      ctx.addIssue({ code: 'custom', message: `O campo "${field.key}" precisa de opções` })
    }
    if (field.type === 'repeater' && !field.fields?.length) {
      ctx.addIssue({ code: 'custom', message: `O repeater "${field.key}" precisa de subcampos` })
    }
    if (field.min !== undefined && field.max !== undefined && field.min > field.max) {
      ctx.addIssue({ code: 'custom', message: `O campo "${field.key}" tem min > max` })
    }
  })

export type FieldDefinition = z.infer<typeof fieldDefinitionSchema>

export const fieldSchemaSchema = z
  .object({
    version: z.literal(1),
    fields: z.array(fieldDefinitionSchema),
  })
  .superRefine((schema, ctx) => {
    const seen = new Set<string>()
    for (const field of schema.fields) {
      if (seen.has(field.key)) {
        ctx.addIssue({ code: 'custom', message: `Chave repetida: "${field.key}"` })
      }
      seen.add(field.key)
    }
    for (const field of schema.fields) {
      if (field.showIf && !seen.has(field.showIf.key)) {
        ctx.addIssue({
          code: 'custom',
          message: `"${field.key}" depende de "${field.showIf.key}", que não existe`,
        })
      }
    }
  })

export type FieldSchema = z.infer<typeof fieldSchemaSchema>

/**
 * Chaves com significado especial nos formulários de RSVP: alimentam as colunas
 * normalizadas `submissions.attending` / `party_size` (estatísticas do admin).
 */
export const RSVP_ATTENDING_KEY = 'attending'
export const RSVP_PARTY_SIZE_KEY = 'party_size'
