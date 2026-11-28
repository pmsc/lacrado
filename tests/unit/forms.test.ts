import { describe, expect, it } from 'vitest'

import { fieldSchemaSchema, type FieldSchema } from '@/features/forms/schema'
import { fieldSchemaToZod } from '@/features/forms/to-zod'

const rsvp: FieldSchema = {
  version: 1,
  fields: [
    { key: 'name', type: 'text', label: { pt: 'Nome' }, required: true },
    { key: 'email', type: 'email', label: { pt: 'Email' } },
    {
      key: 'attending',
      type: 'select',
      label: { pt: 'Vai?' },
      required: true,
      options: [
        { value: 'yes', label: { pt: 'Sim' } },
        { value: 'no', label: { pt: 'Não' } },
      ],
    },
    {
      key: 'party_size',
      type: 'number',
      label: { pt: 'Pessoas' },
      required: true,
      min: 1,
      max: 10,
      showIf: { key: 'attending', equals: 'yes' },
    },
    {
      key: 'dietary',
      type: 'textarea',
      label: { pt: 'Alergias' },
      showIf: { key: 'attending', equals: 'yes' },
    },
  ],
}

describe('fieldSchemaSchema', () => {
  it('aceita um schema válido', () => {
    expect(fieldSchemaSchema.safeParse(rsvp).success).toBe(true)
  })

  it('rejeita chaves repetidas, select sem opções e showIf para campo inexistente', () => {
    const bad = {
      version: 1,
      fields: [
        { key: 'a', type: 'text', label: { pt: 'A' } },
        { key: 'a', type: 'text', label: { pt: 'A' } },
        { key: 'b', type: 'select', label: { pt: 'B' } },
        { key: 'c', type: 'text', label: { pt: 'C' }, showIf: { key: 'zzz', equals: 1 } },
      ],
    }
    const result = fieldSchemaSchema.safeParse(bad)
    expect(result.success).toBe(false)
    const messages = result.error!.issues.map((i) => i.message).join(' | ')
    expect(messages).toMatch(/Chave repetida/)
    expect(messages).toMatch(/precisa de opções/)
    expect(messages).toMatch(/não existe/)
  })

  it('rejeita repeater sem subcampos e chaves fora de snake_case', () => {
    expect(
      fieldSchemaSchema.safeParse({
        version: 1,
        fields: [{ key: 'Programa', type: 'repeater', label: { pt: 'P' } }],
      }).success,
    ).toBe(false)
  })
})

describe('fieldSchemaToZod', () => {
  const validator = fieldSchemaToZod(rsvp)

  it('valida uma resposta "vou" e converte números', () => {
    const r = validator.safeParse({
      name: ' Maria ',
      attending: 'yes',
      party_size: '2',
      dietary: '',
    })
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ name: 'Maria', attending: 'yes', party_size: 2 })
  })

  it('campos com showIf só são obrigatórios quando visíveis (e são descartados quando não)', () => {
    const r = validator.safeParse({ name: 'João', attending: 'no', party_size: 5, dietary: 'x' })
    expect(r.success).toBe(true)
    expect(r.data).toEqual({ name: 'João', attending: 'no' })

    const missing = validator.safeParse({ name: 'João', attending: 'yes' })
    expect(missing.success).toBe(false)
    expect(missing.error!.issues[0]!.path).toEqual(['party_size'])
  })

  it('rejeita obrigatórios vazios, emails inválidos, opções e limites fora do schema', () => {
    const r = validator.safeParse({ name: '', email: 'não-é-email', attending: 'talvez' })
    expect(r.success).toBe(false)
    const paths = r.error!.issues.map((i) => i.path[0])
    expect(paths).toEqual(expect.arrayContaining(['name', 'email', 'attending']))

    expect(validator.safeParse({ name: 'A', attending: 'yes', party_size: 11 }).success).toBe(false)
  })

  it('ignora chaves desconhecidas', () => {
    const r = validator.safeParse({ name: 'A', attending: 'no', admin: true })
    expect(r.data).toEqual({ name: 'A', attending: 'no' })
  })

  it('valida repeaters, localizações, datas e horas', () => {
    const v = fieldSchemaToZod({
      version: 1,
      fields: [
        {
          key: 'schedule',
          type: 'repeater',
          label: { pt: 'Programa' },
          fields: [
            { key: 'time', type: 'time', label: { pt: 'Hora' }, required: true },
            { key: 'title', type: 'text', label: { pt: 'Momento' }, required: true },
          ],
        },
        { key: 'venue', type: 'location', label: { pt: 'Local' }, required: true },
        { key: 'day', type: 'date', label: { pt: 'Dia' } },
      ],
    })
    expect(
      v.safeParse({
        schedule: [{ time: '16:00', title: 'Cerimónia' }],
        venue: { address: 'Rua X, Lisboa', lat: 38.7, lng: -9.1 },
        day: '2027-06-12',
      }).success,
    ).toBe(true)
    expect(
      v.safeParse({ schedule: [{ time: '25:00', title: 'x' }], venue: { address: 'x' } }).success,
    ).toBe(false)
    expect(v.safeParse({ venue: { address: '' } }).success).toBe(false)
    expect(v.safeParse({ venue: { address: 'x' }, day: '12/06/2027' }).success).toBe(false)
  })
})
