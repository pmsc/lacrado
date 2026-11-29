import { describe, expect, it } from 'vitest'

import { fieldSchemaSchema } from '@/features/forms/schema'
import { monogramFrom } from '@/features/blocks/headline'
import { blockEditorFields, blockPropsSchemas } from '@/features/blocks/props'
import { BLOCK_TYPES, blockInstancesSchema, blockTemplatesSchema } from '@/features/blocks/schema'
import { resolveText } from '@/features/blocks/values'

import { jsonLiterals } from './sql-json'

describe('registo de blocos', () => {
  it.each(BLOCK_TYPES)('%s tem schema de conteúdo e campos do editor válidos', (type) => {
    expect(blockPropsSchemas[type].safeParse({}).success).toBe(true)
    expect(fieldSchemaSchema.safeParse(blockEditorFields[type]).success).toBe(true)
  })

  it('os presets dos tipos de evento são blocos válidos', () => {
    const presets = jsonLiterals('20261128120900_seed_catalog.sql').filter(
      (v) => Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && 'type' in v[0],
    )
    expect(presets.length).toBeGreaterThanOrEqual(7)
    for (const preset of presets) {
      const blocks = blockTemplatesSchema.parse(preset)
      for (const b of blocks)
        expect(blockPropsSchemas[b.type].safeParse(b.props).success).toBe(true)
    }
  })

  it('os presets novos (Fase 4) são blocos válidos', () => {
    const presets = jsonLiterals('20261129180000_catalog_fase4.sql').filter(Array.isArray)
    expect(presets).toHaveLength(5)
    for (const preset of presets) blockTemplatesSchema.parse(preset)
  })

  it('os blocos das demos são válidos (ids únicos, props válidas)', () => {
    const lists = jsonLiterals('20261129100100_demo_events.sql').filter(Array.isArray)
    expect(lists).toHaveLength(2)
    for (const list of lists) {
      const blocks = blockInstancesSchema.parse(list)
      expect(new Set(blocks.map((b) => b.id)).size).toBe(blocks.length)
      for (const b of blocks) {
        const parsed = blockPropsSchemas[b.type].safeParse(b.props)
        expect(parsed.success, `${b.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true)
      }
    }
  })
})

describe('valores de conteúdo', () => {
  it('textos simples e traduzidos', () => {
    expect(resolveText('Olá', 'en')).toBe('Olá')
    expect(resolveText({ pt: 'Olá', en: 'Hello' }, 'en')).toBe('Hello')
    expect(resolveText({ pt: 'Olá' }, 'en')).toBe('Olá')
    expect(resolveText(undefined, 'pt')).toBe('')
    expect(resolveText(42, 'pt')).toBe('')
  })

  it('monograma a partir do título', () => {
    expect(monogramFrom('Inês & Duarte')).toBe('ID')
    expect(monogramFrom('Ana e Rui')).toBe('AR')
    expect(monogramFrom('Marta')).toBe('M')
    expect(monogramFrom('')).toBe('L')
  })
})
