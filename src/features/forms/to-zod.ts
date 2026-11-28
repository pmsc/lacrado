import { z } from 'zod'

import type { FieldDefinition, FieldSchema } from './schema'

const PHONE = /^\+?[0-9 ()-]{6,20}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const isEmpty = (v: unknown) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

/** Validador de um único valor (sem a regra "obrigatório", tratada no objeto). */
function valueSchema(field: FieldDefinition): z.ZodType {
  const { min, max } = field
  switch (field.type) {
    case 'text':
      return z
        .string()
        .trim()
        .max(max ?? 500)
    case 'textarea':
    case 'richtext':
      return z
        .string()
        .trim()
        .max(max ?? 5000)
    case 'email':
      return z.email()
    case 'phone':
      return z.string().trim().regex(PHONE, 'Número de telefone inválido')
    case 'url':
      return z.url()
    case 'number': {
      let n = z.coerce.number()
      if (min !== undefined) n = n.min(min)
      if (max !== undefined) n = n.max(max)
      return n
    }
    case 'date':
      return z.string().regex(DATE, 'Data inválida (AAAA-MM-DD)')
    case 'time':
      return z.string().regex(TIME, 'Hora inválida (HH:MM)')
    case 'datetime':
      return z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Data/hora inválida')
    case 'select':
      return z.enum((field.options ?? []).map((o) => o.value) as [string, ...string[]])
    case 'multiselect': {
      const values = (field.options ?? []).map((o) => o.value) as [string, ...string[]]
      let arr = z.array(z.enum(values))
      if (min !== undefined) arr = arr.min(min)
      if (max !== undefined) arr = arr.max(max)
      return arr
    }
    case 'checkbox':
      return z.boolean()
    case 'image':
      return z.string().min(1)
    case 'gallery':
      return z.array(z.string().min(1)).max(max ?? 100)
    case 'location':
      return z.object({
        name: z.string().trim().max(200).optional(),
        address: z.string().trim().min(1).max(500),
        lat: z.number().min(-90).max(90).optional(),
        lng: z.number().min(-180).max(180).optional(),
        map_url: z.url().optional(),
      })
    case 'repeater': {
      let arr = z.array(fieldSchemaToZod({ version: 1, fields: field.fields ?? [] }))
      if (min !== undefined) arr = arr.min(min)
      if (max !== undefined) arr = arr.max(max)
      return arr
    }
  }
}

function isVisible(field: FieldDefinition, data: Record<string, unknown>) {
  return !field.showIf || data[field.showIf.key] === field.showIf.equals
}

/**
 * Converte um FieldSchema (JSON guardado na BD) num validador Zod.
 * - Campos vazios (`''`, `[]`, `null`) contam como "não preenchidos".
 * - `required` só se aplica a campos visíveis (`showIf` satisfeito).
 * - Campos escondidos e chaves desconhecidas são descartados do resultado.
 */
export function fieldSchemaToZod(schema: FieldSchema) {
  const validators = new Map(schema.fields.map((f) => [f.key, valueSchema(f)]))

  return z.record(z.string(), z.unknown()).transform((input, ctx) => {
    const output: Record<string, unknown> = {}
    for (const field of schema.fields) {
      if (!isVisible(field, input)) continue
      const raw = input[field.key]
      if (isEmpty(raw)) {
        if (field.required) {
          ctx.addIssue({ code: 'custom', path: [field.key], message: 'Campo obrigatório' })
        }
        continue
      }
      const parsed = validators.get(field.key)!.safeParse(raw)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          ctx.addIssue({ code: 'custom', path: [field.key, ...issue.path], message: issue.message })
        }
        continue
      }
      output[field.key] = parsed.data
    }
    return output
  })
}
