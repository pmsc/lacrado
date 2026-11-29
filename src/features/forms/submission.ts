import type { z } from 'zod'

import {
  RSVP_ATTENDING_KEY,
  RSVP_PARTY_SIZE_KEY,
  type FieldDefinition,
  type FieldSchema,
} from './schema'
import { fieldSchemaToZod } from './to-zod'

/**
 * Respostas a formulários: conversão do FormData, validação com o schema do
 * formulário e extração das colunas normalizadas (presença e nº de pessoas).
 * Funções puras, partilhadas pelo RSVP público e pelo admin do anfitrião.
 */

/** Tipos de campo que os convidados/anfitriões preenchem num formulário de respostas. */
export const ANSWERABLE_TYPES = new Set<FieldDefinition['type']>([
  'text',
  'textarea',
  'richtext',
  'email',
  'phone',
  'url',
  'number',
  'date',
  'time',
  'datetime',
  'select',
  'multiselect',
  'checkbox',
])

export function answerableFields(schema: FieldSchema) {
  return schema.fields.filter((f) => ANSWERABLE_TYPES.has(f.type))
}

/** Campos do formulário HTML → valores no formato que o schema espera. */
export function valuesFromFormData(schema: FieldSchema, formData: FormData) {
  const values: Record<string, unknown> = {}
  for (const field of answerableFields(schema)) {
    const name = `f_${field.key}`
    switch (field.type) {
      case 'checkbox':
        values[field.key] = formData.get(name) === 'on'
        break
      case 'multiselect':
        values[field.key] = formData.getAll(name).map(String)
        break
      default: {
        const raw = formData.get(name)
        values[field.key] = typeof raw === 'string' ? raw.trim() : ''
      }
    }
  }
  return values
}

export type FieldErrors = Record<string, 'required' | 'invalid'>

export type ParsedAnswers =
  { ok: true; data: Record<string, unknown> } | { ok: false; errors: FieldErrors }

/** Valida as respostas (campos escondidos por `showIf` são ignorados). */
export function parseAnswers(schema: FieldSchema, values: Record<string, unknown>): ParsedAnswers {
  const fields = answerableFields(schema)
  const result = fieldSchemaToZod({ version: 1, fields }).safeParse(values)
  if (result.success) {
    // Um checkbox por marcar é "false" (não falta resposta).
    const data = { ...result.data }
    for (const f of fields) {
      if (f.type === 'checkbox' && values[f.key] === false && isVisible(f, values))
        data[f.key] = false
    }
    return { ok: true, data }
  }
  return { ok: false, errors: toFieldErrors(result.error) }
}

function isVisible(field: FieldDefinition, values: Record<string, unknown>) {
  return !field.showIf || values[field.showIf.key] === field.showIf.equals
}

function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? '')
    if (!key || errors[key]) continue
    errors[key] = issue.message === 'Campo obrigatório' ? 'required' : 'invalid'
  }
  return errors
}

/**
 * Colunas normalizadas da submissão. `attending` vem de um campo `attending`
 * ("yes"/"no" ou checkbox); sem esse campo fica `null` (ex.: inscrições).
 */
export function normalizeRsvp(data: Record<string, unknown>) {
  const raw = data[RSVP_ATTENDING_KEY]
  const attending =
    raw === 'yes' || raw === true ? true : raw === 'no' || raw === false ? false : null
  const sizeRaw = Number(data[RSVP_PARTY_SIZE_KEY])
  const size = Number.isFinite(sizeRaw) && sizeRaw >= 0 ? Math.floor(sizeRaw) : null
  const partySize = attending === false ? 0 : (size ?? (attending ? 1 : null))
  return { attending, partySize }
}
