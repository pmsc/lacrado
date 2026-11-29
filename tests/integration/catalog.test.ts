import { describe, expect, it } from 'vitest'

import { blockInstancesSchema, blockTemplatesSchema } from '@/features/blocks/schema'
import { fieldSchemaSchema } from '@/features/forms/schema'
import { themeTokensSchema } from '@/features/themes/schema'
import { featuresSchema } from '@/lib/features'

import { anonClient, serviceClient } from './clients'

/** O catálogo guardado na BD respeita os formatos que a app espera. */
describe('catálogo (migration de dados)', () => {
  it('tipos de evento: field_schema, default_rsvp_schema e default_blocks válidos', async () => {
    const { data, error } = await anonClient()
      .from('event_types')
      .select('slug, field_schema, default_rsvp_schema, default_blocks')
    expect(error).toBeNull()
    expect(data?.map((t) => t.slug).sort()).toEqual([
      'aniversario',
      'batizado',
      'casamento',
      'churrasco',
      'corporativo',
      'noivado',
      'personalizado',
      'workshop',
    ])
    for (const t of data!) {
      expect(
        fieldSchemaSchema.safeParse(t.field_schema).error?.issues,
        `${t.slug}.field_schema`,
      ).toBeUndefined()
      expect(
        fieldSchemaSchema.safeParse(t.default_rsvp_schema).error?.issues,
        `${t.slug}.default_rsvp_schema`,
      ).toBeUndefined()
      expect(
        blockTemplatesSchema.safeParse(t.default_blocks).error?.issues,
        `${t.slug}.default_blocks`,
      ).toBeUndefined()
    }
  })

  it('temas: tokens válidos; 3 por tipo (exceto Personalizado) + 1 universal', async () => {
    const { data } = await anonClient().from('themes').select('slug, tokens, event_type_id')
    for (const th of data!) {
      expect(themeTokensSchema.safeParse(th.tokens).error?.issues, th.slug).toBeUndefined()
    }
    expect(data!.filter((t) => t.event_type_id === null)).toHaveLength(1)
    expect(data).toHaveLength(22)
    const { data: types } = await anonClient().from('event_types').select('id, slug')
    for (const type of types!.filter((t) => t.slug !== 'personalizado')) {
      expect(
        data!.filter((t) => t.event_type_id === type.id).length,
        type.slug,
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('pacotes: features completas e preços por definir (placeholder)', async () => {
    const { data } = await anonClient()
      .from('packages')
      .select('slug, features, price_cents, price_label')
    expect(data?.map((p) => p.slug)).toEqual(
      expect.arrayContaining(['essencial', 'premium', 'exclusivo']),
    )
    for (const p of data!) {
      expect(featuresSchema.strict().safeParse(p.features).error?.issues, p.slug).toBeUndefined()
      expect(p.price_cents).toBeNull()
      expect(JSON.stringify(p.price_label)).toContain('PLACEHOLDER')
    }
  })

  it('os blocos dos convites do seed são instâncias válidas', async () => {
    const { data } = await serviceClient().from('events').select('slug, blocks')
    for (const e of data!) {
      expect(blockInstancesSchema.safeParse(e.blocks).error?.issues, e.slug).toBeUndefined()
    }
  })
})
