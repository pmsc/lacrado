import { describe, expect, it } from 'vitest'

import { fieldSchemaSchema } from '@/features/forms/schema'
import { normalizeRsvp, parseAnswers, valuesFromFormData } from '@/features/forms/submission'

import { jsonLiterals } from './sql-json'

// O RSVP por defeito do Casamento (catálogo).
const rsvp = jsonLiterals('20261128120900_seed_catalog.sql')
  .map((v) => fieldSchemaSchema.safeParse(v))
  .filter((r) => r.success && r.data.fields.some((f) => f.key === 'menu'))
  .map((r) => r.data!)[0]!

function form(entries: Record<string, string | string[]>) {
  const fd = new FormData()
  for (const [k, v] of Object.entries(entries)) {
    for (const value of Array.isArray(v) ? v : [v]) fd.append(`f_${k}`, value)
  }
  return fd
}

describe('respostas a formulários', () => {
  it('aceita um "vou" completo e normaliza presença e pessoas', () => {
    const values = valuesFromFormData(
      rsvp,
      form({
        name: 'Maria',
        attending: 'yes',
        party_size: '2',
        menu: 'fish',
        needs_transport: 'on',
      }),
    )
    const parsed = parseAnswers(rsvp, values)
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    expect(parsed.data).toMatchObject({
      name: 'Maria',
      attending: 'yes',
      party_size: 2,
      menu: 'fish',
      needs_transport: true,
    })
    expect(normalizeRsvp(parsed.data)).toEqual({ attending: true, partySize: 2 })
  })

  it('"não vou" ignora os campos que só aparecem para quem vai', () => {
    const values = valuesFromFormData(
      rsvp,
      form({ name: 'John', attending: 'no', party_size: '5', menu: 'meat' }),
    )
    const parsed = parseAnswers(rsvp, values)
    expect(parsed.ok && parsed.data).toEqual({ name: 'John', attending: 'no' })
    expect(normalizeRsvp({ attending: 'no' })).toEqual({ attending: false, partySize: 0 })
  })

  it('aponta os campos obrigatórios em falta e os inválidos', () => {
    const parsed = parseAnswers(
      rsvp,
      valuesFromFormData(rsvp, form({ attending: 'yes', email: 'nao-e-email' })),
    )
    expect(parsed.ok).toBe(false)
    if (parsed.ok) return
    expect(parsed.errors).toMatchObject({
      name: 'required',
      party_size: 'required',
      email: 'invalid',
    })
  })

  it('opção que não existe é inválida', () => {
    const parsed = parseAnswers(
      rsvp,
      valuesFromFormData(rsvp, form({ name: 'X', attending: 'talvez' })),
    )
    expect(!parsed.ok && parsed.errors.attending).toBe('invalid')
  })

  it('sem campo de presença (inscrição) fica null', () => {
    expect(normalizeRsvp({ name: 'Ana' })).toEqual({ attending: null, partySize: null })
    expect(normalizeRsvp({ attending: 'yes' })).toEqual({ attending: true, partySize: 1 })
  })
})
