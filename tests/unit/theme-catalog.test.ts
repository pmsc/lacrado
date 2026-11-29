import { describe, expect, it } from 'vitest'

import { contrastRatio, readableOn } from '@/features/themes/css'
import { THEME_FONT_FAMILIES } from '@/features/themes/font-families'
import { themeTokensSchema } from '@/features/themes/schema'

import { jsonLiterals } from './sql-json'

const tokens = [
  ...jsonLiterals('20261129100000_theme_tokens_fase2.sql'),
  ...jsonLiterals('20261129180000_catalog_fase4.sql'),
]
  .map((value) => themeTokensSchema.safeParse(value))
  .filter((r) => r.success)
  .map((r) => r.data)

describe('temas do catálogo (Fase 2)', () => {
  it('as migrations trazem os 7 + 15 temas com tokens válidos', () => {
    expect(tokens).toHaveLength(22)
  })

  it.each(tokens.map((t, i) => [i, t] as const))('tema %i cumpre o contraste AA', (_, t) => {
    const { background, surface, text, muted, primary } = t.colors
    expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(text, surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(muted, background)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(muted, surface)).toBeGreaterThanOrEqual(4.5)
    // Botões "outline" e links usam primary como cor de texto.
    expect(contrastRatio(primary, background)).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(readableOn(primary), primary)).toBeGreaterThanOrEqual(4.5)
  })

  it('só usa fontes carregadas pelo motor', () => {
    const families: readonly string[] = THEME_FONT_FAMILIES
    for (const t of tokens) {
      expect(families).toContain(t.fonts.heading)
      expect(families).toContain(t.fonts.body)
    }
  })
})
