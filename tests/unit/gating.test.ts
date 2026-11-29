import { describe, expect, it } from 'vitest'

import { allowedLocales, isBlockAllowed } from '@/features/blocks/gating'
import { DEFAULT_FEATURES, getEventFeatures } from '@/lib/features'

import { jsonLiterals } from './sql-json'

const [essencial, premium, exclusivo] = jsonLiterals('20261128120900_seed_catalog.sql')
  .filter((v): v is Record<string, unknown> => !!v && typeof v === 'object' && 'excel_export' in v)
  .map((pkg) => getEventFeatures(pkg, {}))

describe('blocos por pacote', () => {
  it('lê os 3 pacotes do catálogo', () => {
    expect([essencial, premium, exclusivo].every(Boolean)).toBe(true)
  })

  it('Essencial: só secções essenciais, sem contagem, calendário nem selo', () => {
    expect(isBlockAllowed('hero', essencial!)).toBe(true)
    expect(isBlockAllowed('venue', essencial!)).toBe(true)
    expect(isBlockAllowed('form', essencial!)).toBe(true)
    expect(isBlockAllowed('story', essencial!)).toBe(false)
    expect(isBlockAllowed('gifts', essencial!)).toBe(false)
    expect(isBlockAllowed('countdown', essencial!)).toBe(false)
    expect(isBlockAllowed('calendar', essencial!)).toBe(false)
    expect(isBlockAllowed('envelope', essencial!)).toBe(false)
  })

  it('Premium: todas as secções, contagem e calendário; selo não', () => {
    expect(isBlockAllowed('story', premium!)).toBe(true)
    expect(isBlockAllowed('countdown', premium!)).toBe(true)
    expect(isBlockAllowed('calendar', premium!)).toBe(true)
    expect(isBlockAllowed('envelope', premium!)).toBe(false)
  })

  it('Exclusivo: tudo, incluindo a abertura com selo', () => {
    expect(isBlockAllowed('envelope', exclusivo!)).toBe(true)
  })

  it('um extra avulso no convite liga a funcionalidade', () => {
    expect(
      isBlockAllowed('countdown', getEventFeatures(DEFAULT_FEATURES, { countdown: true })),
    ).toBe(true)
  })
})

describe('línguas por pacote', () => {
  it('corta ao máximo do pacote, com a língua por defeito primeiro', () => {
    expect(allowedLocales(['pt', 'en'], 'pt', essencial!)).toEqual(['pt'])
    expect(allowedLocales(['en', 'pt'], 'pt', essencial!)).toEqual(['pt'])
    expect(allowedLocales(['pt', 'en', 'fr'], 'pt', premium!)).toEqual(['pt', 'en'])
    expect(allowedLocales(['pt', 'en', 'fr'], 'en', exclusivo!)).toEqual(['en', 'pt', 'fr'])
  })
})
