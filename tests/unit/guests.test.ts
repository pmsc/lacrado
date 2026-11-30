import { describe, expect, it } from 'vitest'

import { parseGuestCsv } from '@/features/guests/csv'
import {
  guestsToRemind,
  inReminderWindow,
  responseDeadline,
} from '@/features/guests/reminder-logic'

describe('parseGuestCsv', () => {
  it('lê o CSV do Excel em PT (;) com cabeçalho, BOM, aspas e acentos', () => {
    const csv =
      '﻿Nome;E-mail;Telemóvel;Grupo;Nº pessoas\n"Silva, Ana";ANA@Exemplo.pt;912 345 678;Família;2\nRui;;;Amigos;\n'
    expect(parseGuestCsv(csv)).toEqual({
      rows: [
        {
          name: 'Silva, Ana',
          email: 'ana@exemplo.pt',
          phone: '912 345 678',
          group: 'Família',
          maxParty: 2,
        },
        { name: 'Rui', email: null, phone: null, group: 'Amigos', maxParty: 1 },
      ],
      errors: [],
    })
  })
  it('aceita vírgulas e cabeçalhos em inglês', () => {
    const { rows } = parseGuestCsv('name,email,people\nAna,ana@x.pt,3')
    expect(rows).toEqual([
      { name: 'Ana', email: 'ana@x.pt', phone: null, group: null, maxParty: 3 },
    ])
  })
  it('sem cabeçalho: nome e email nas duas primeiras colunas', () => {
    expect(parseGuestCsv('Ana;ana@x.pt\nRui').rows.map((r) => r.name)).toEqual(['Ana', 'Rui'])
  })
  it('devolve as linhas com erro e ignora-as', () => {
    const { rows, errors } = parseGuestCsv(
      'nome;email;pessoas\n;a@x.pt;1\nAna;nao-e-email;1\nRui;;99\nBia;;2',
    )
    expect(rows.map((r) => r.name)).toEqual(['Bia'])
    expect(errors).toEqual([
      { line: 2, message: 'missing_name' },
      { line: 3, message: 'invalid_email' },
      { line: 4, message: 'invalid_party' },
    ])
  })
})

describe('lembretes', () => {
  const now = Date.parse('2027-08-29T12:00:00Z')
  it('prazo: o do formulário, senão o do convite', () => {
    expect(responseDeadline('2027-09-01T00:00:00Z', '2027-08-01T00:00:00Z')).toBe(
      '2027-09-01T00:00:00Z',
    )
    expect(responseDeadline(null, '2027-08-01T00:00:00Z')).toBe('2027-08-01T00:00:00Z')
    expect(responseDeadline(undefined, null)).toBeNull()
  })
  it('janela: nos N dias antes do prazo, e nunca depois', () => {
    expect(inReminderWindow('2027-09-01T00:00:00Z', 3, now)).toBe(true)
    expect(inReminderWindow('2027-09-05T00:00:00Z', 3, now)).toBe(false)
    expect(inReminderWindow('2027-08-28T00:00:00Z', 3, now)).toBe(false)
    expect(inReminderWindow(null, 3, now)).toBe(false)
  })
  it('só convidados sem resposta e com email; o envio manual repete depois de 24 h', () => {
    const guests = [
      { id: 1, email: 'a@x.pt', status: 'pending', remindedAt: null },
      { id: 2, email: null, status: 'pending', remindedAt: null },
      { id: 3, email: 'c@x.pt', status: 'yes', remindedAt: null },
      { id: 4, email: 'd@x.pt', status: 'pending', remindedAt: '2027-08-27T12:00:00Z' },
      { id: 5, email: 'e@x.pt', status: 'pending', remindedAt: '2027-08-29T06:00:00Z' },
    ]
    expect(guestsToRemind(guests, 'auto', now).map((g) => g.id)).toEqual([1])
    expect(guestsToRemind(guests, 'manual', now).map((g) => g.id)).toEqual([1, 4])
  })
})
