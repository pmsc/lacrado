import { formatAnswer } from '@/features/forms/format'
import type { FieldDefinition, FieldSchema } from '@/features/forms/schema'
import { answerableFields } from '@/features/forms/submission'
import { pickLocalized } from '@/lib/i18n/localized'

/**
 * Respostas no admin do anfitrião: filtros, ordenação, estatísticas e colunas.
 * Funções puras, partilhadas pela tabela (browser) e pelas exportações (servidor),
 * para que o Excel/PDF respeitem exatamente os filtros que estão no ecrã.
 */

export type ResponseRow = {
  id: string
  data: Record<string, unknown>
  attending: boolean | null
  party_size: number | null
  origin: 'guest' | 'admin' | 'import'
  locale: string | null
  created_at: string
  updated_at: string
}

export type Filters = {
  q: string
  attending: 'all' | 'yes' | 'no' | 'unknown'
  /** Filtros por opção de campos `select`/`multiselect`: chave → valor. */
  options: Record<string, string>
  sort: string
  dir: 'asc' | 'desc'
}

export const DEFAULT_FILTERS: Filters = {
  q: '',
  attending: 'all',
  options: {},
  sort: 'created_at',
  dir: 'desc',
}

const YES_NO = { yes: 'Sim', no: 'Não' }

/** Lê os filtros de um URL (`?q=&presenca=&ordem=&dir=&o_menu=fish`). */
export function filtersFromParams(params: URLSearchParams): Filters {
  const attending = params.get('presenca')
  const dir = params.get('dir')
  const options: Record<string, string> = {}
  for (const [key, value] of params) {
    if (key.startsWith('o_') && value) options[key.slice(2)] = value
  }
  return {
    q: params.get('q') ?? '',
    attending:
      attending === 'yes' || attending === 'no' || attending === 'unknown' ? attending : 'all',
    options,
    sort: params.get('ordem') || DEFAULT_FILTERS.sort,
    dir: dir === 'asc' ? 'asc' : 'desc',
  }
}

export function filtersToParams(filters: Filters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.attending !== 'all') params.set('presenca', filters.attending)
  for (const [key, value] of Object.entries(filters.options))
    if (value) params.set(`o_${key}`, value)
  if (filters.sort !== DEFAULT_FILTERS.sort) params.set('ordem', filters.sort)
  if (filters.dir !== DEFAULT_FILTERS.dir) params.set('dir', filters.dir)
  return params
}

/** Texto sem acentos e em minúsculas, para a pesquisa. */
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function filterSubmissions(
  rows: ResponseRow[],
  schema: FieldSchema,
  filters: Filters,
  locale = 'pt',
) {
  const fields = answerableFields(schema)
  const q = normalize(filters.q.trim())
  return rows.filter((row) => {
    if (filters.attending === 'yes' && row.attending !== true) return false
    if (filters.attending === 'no' && row.attending !== false) return false
    if (filters.attending === 'unknown' && row.attending !== null) return false
    for (const [key, value] of Object.entries(filters.options)) {
      if (!value) continue
      const answer = row.data[key]
      if (Array.isArray(answer) ? !answer.includes(value) : answer !== value) return false
    }
    if (q) {
      const haystack = fields.map((f) => formatAnswer(f, row.data[f.key], locale, YES_NO)).join(' ')
      if (!normalize(haystack).includes(q)) return false
    }
    return true
  })
}

export function sortSubmissions(
  rows: ResponseRow[],
  schema: FieldSchema,
  filters: Filters,
  locale = 'pt',
) {
  const field = answerableFields(schema).find((f) => f.key === filters.sort)
  const value = (row: ResponseRow): string | number => {
    if (filters.sort === 'created_at') return row.created_at
    if (!field) return ''
    const raw = row.data[field.key]
    if (field.type === 'number') return Number(raw ?? -Infinity)
    return normalize(formatAnswer(field, raw, locale, YES_NO))
  }
  const sign = filters.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const va = value(a)
    const vb = value(b)
    return (va < vb ? -1 : va > vb ? 1 : 0) * sign
  })
}

export function applyFilters(
  rows: ResponseRow[],
  schema: FieldSchema,
  filters: Filters,
  locale = 'pt',
) {
  return sortSubmissions(filterSubmissions(rows, schema, filters, locale), schema, filters, locale)
}

/** Campos com texto livre sobre alimentação (alergias, restrições…). */
function isDietaryField(field: FieldDefinition) {
  return /diet|alerg|allerg|restri/i.test(field.key)
}

export type ResponseStats = {
  replies: number
  yes: number
  no: number
  unknown: number
  people: number
  options: {
    key: string
    label: string
    counts: { value: string; label: string; count: number }[]
  }[]
  dietary: { label: string; notes: { name: string; text: string }[] } | null
}

/** Resumo: presenças, pessoas, opções escolhidas (por quem vai) e restrições alimentares. */
export function computeStats(
  rows: ResponseRow[],
  schema: FieldSchema,
  locale = 'pt',
): ResponseStats {
  const fields = answerableFields(schema)
  const going = rows.filter((r) => r.attending !== false)
  const options = fields
    .filter((f) => (f.type === 'select' || f.type === 'multiselect') && f.key !== 'attending')
    .map((f) => ({
      key: f.key,
      label: pickLocalized(f.label, locale),
      counts: (f.options ?? []).map((o) => ({
        value: o.value,
        label: pickLocalized(o.label, locale),
        count: going.filter((r) => {
          const v = r.data[f.key]
          return Array.isArray(v) ? v.includes(o.value) : v === o.value
        }).length,
      })),
    }))
  const dietaryField = fields.find(isDietaryField)
  const dietary = dietaryField
    ? {
        label: pickLocalized(dietaryField.label, locale),
        notes: going
          .map((r) => ({
            name: typeof r.data.name === 'string' ? r.data.name : '—',
            text:
              typeof r.data[dietaryField.key] === 'string'
                ? (r.data[dietaryField.key] as string).trim()
                : '',
          }))
          .filter((n) => n.text !== ''),
      }
    : null

  return {
    replies: rows.length,
    yes: rows.filter((r) => r.attending === true).length,
    no: rows.filter((r) => r.attending === false).length,
    unknown: rows.filter((r) => r.attending === null).length,
    people: rows.filter((r) => r.attending === true).reduce((s, r) => s + (r.party_size ?? 1), 0),
    options,
    dietary,
  }
}

/** Colunas da tabela/exportação: uma por campo do formulário + data de receção. */
export function responseColumns(schema: FieldSchema, locale = 'pt') {
  return answerableFields(schema).map((f) => ({
    key: f.key,
    label: pickLocalized(f.label, locale),
    field: f,
  }))
}

export function cellText(field: FieldDefinition, row: ResponseRow, locale = 'pt', yesNo = YES_NO) {
  return formatAnswer(field, row.data[field.key], locale, yesNo)
}
