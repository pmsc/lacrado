import { describe, expect, it } from 'vitest'

import {
  applyFilters,
  computeStats,
  DEFAULT_FILTERS,
  filtersFromParams,
  filtersToParams,
  type ResponseRow,
} from '@/features/admin/responses'
import { fieldSchemaSchema } from '@/features/forms/schema'

import { jsonLiterals } from './sql-json'

const schema = jsonLiterals('20261128120900_seed_catalog.sql')
  .map((v) => fieldSchemaSchema.safeParse(v))
  .filter((r) => r.success && r.data.fields.some((f) => f.key === 'menu'))
  .map((r) => r.data!)[0]!

let n = 0
const row = (
  data: Record<string, unknown>,
  attending: boolean | null,
  party: number | null,
): ResponseRow => ({
  id: String(++n),
  data,
  attending,
  party_size: party,
  origin: 'guest',
  locale: 'pt',
  created_at: `2027-01-0${n}T10:00:00Z`,
  updated_at: `2027-01-0${n}T10:00:00Z`,
})

const rows = [
  row(
    {
      name: 'Maria Oliveira',
      attending: 'yes',
      party_size: 2,
      menu: 'fish',
      dietary: 'Sem glúten',
    },
    true,
    2,
  ),
  row({ name: 'João Sá', attending: 'yes', party_size: 1, menu: 'meat' }, true, 1),
  row({ name: 'John Smith', attending: 'no' }, false, 0),
  row(
    { name: 'Inês', attending: 'yes', party_size: 3, menu: 'fish', dietary: 'Vegetariana' },
    true,
    3,
  ),
]

describe('filtros e ordenação das respostas', () => {
  it('pesquisa sem acentos e sem maiúsculas', () => {
    const out = applyFilters(rows, schema, { ...DEFAULT_FILTERS, q: 'joao' })
    expect(out.map((r) => r.data.name)).toEqual(['João Sá'])
    expect(applyFilters(rows, schema, { ...DEFAULT_FILTERS, q: 'GLUTEN' })).toHaveLength(1)
  })

  it('filtra por presença e por opção', () => {
    expect(applyFilters(rows, schema, { ...DEFAULT_FILTERS, attending: 'no' })).toHaveLength(1)
    const fish = applyFilters(rows, schema, {
      ...DEFAULT_FILTERS,
      attending: 'yes',
      options: { menu: 'fish' },
    })
    expect(fish.map((r) => r.data.name).sort()).toEqual(['Inês', 'Maria Oliveira'])
  })

  it('um filtro de opção vazio ("Qualquer") não filtra', () => {
    expect(applyFilters(rows, schema, { ...DEFAULT_FILTERS, options: { menu: '' } })).toHaveLength(
      4,
    )
  })

  it('ordena por campo e pela data', () => {
    const byName = applyFilters(rows, schema, { ...DEFAULT_FILTERS, sort: 'name', dir: 'asc' })
    expect(byName.map((r) => r.data.name)).toEqual([
      'Inês',
      'João Sá',
      'John Smith',
      'Maria Oliveira',
    ])
    const byPeople = applyFilters(rows, schema, {
      ...DEFAULT_FILTERS,
      sort: 'party_size',
      dir: 'desc',
    })
    expect(byPeople[0]!.data.name).toBe('Inês')
    expect(applyFilters(rows, schema, DEFAULT_FILTERS)[0]!.data.name).toBe('Inês') // mais recente primeiro
  })

  it('filtros ↔ URL', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      q: 'ana',
      attending: 'yes' as const,
      options: { menu: 'fish' },
      sort: 'name',
      dir: 'asc' as const,
    }
    const params = filtersToParams(filters)
    expect(params.toString()).toBe('q=ana&presenca=yes&o_menu=fish&ordem=name&dir=asc')
    expect(filtersFromParams(params)).toEqual(filters)
    expect(filtersFromParams(new URLSearchParams('presenca=talvez'))).toEqual(DEFAULT_FILTERS)
  })
})

describe('estatísticas', () => {
  it('conta presenças, pessoas, opções de menu e restrições', () => {
    const stats = computeStats(rows, schema)
    expect(stats).toMatchObject({ replies: 4, yes: 3, no: 1, unknown: 0, people: 6 })
    const menu = stats.options.find((o) => o.key === 'menu')!
    expect(Object.fromEntries(menu.counts.map((c) => [c.value, c.count]))).toMatchObject({
      fish: 2,
      meat: 1,
      vegetarian: 0,
    })
    expect(stats.dietary?.notes).toEqual([
      { name: 'Maria Oliveira', text: 'Sem glúten' },
      { name: 'Inês', text: 'Vegetariana' },
    ])
  })
})
