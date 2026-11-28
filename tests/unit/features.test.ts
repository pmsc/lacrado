import { describe, expect, it } from 'vitest'

import { resolveThemeTokens, themeTokensSchema, type ThemeTokens } from '@/features/themes/schema'
import { DEFAULT_FEATURES, getEventFeatures, hasFeature } from '@/lib/features'

describe('getEventFeatures', () => {
  it('sem pacote devolve os defaults', () => {
    expect(getEventFeatures(null, {})).toEqual(DEFAULT_FEATURES)
  })

  it('o pacote ativa features e os extras do convite sobrepõem-se', () => {
    const f = getEventFeatures(
      { pdf_export: true, max_locales: 2 },
      { save_the_date: true, max_locales: null },
    )
    expect(f.pdf_export).toBe(true)
    expect(f.save_the_date).toBe(true)
    expect(f.max_locales).toBeNull()
    expect(f.countdown).toBe(false)
  })

  it('ignora chaves desconhecidas e valores com tipo errado', () => {
    const f = getEventFeatures({ pdf_export: 'sim', hack: true, theme_level: 'tudo' }, null)
    expect(f.pdf_export).toBe(false)
    expect(f.theme_level).toBe('single')
    expect(f).not.toHaveProperty('hack')
  })

  it('hasFeature', () => {
    const f = getEventFeatures({ calendar: true }, {})
    expect(hasFeature(f, 'calendar')).toBe(true)
    expect(hasFeature(f, 'music')).toBe(false)
  })
})

describe('resolveThemeTokens', () => {
  const base: ThemeTokens = themeTokensSchema.parse({
    colors: {
      background: '#ffffff',
      surface: '#ffffff',
      text: '#111111',
      muted: '#666666',
      primary: '#7a1f2b',
      accent: '#b8955a',
    },
    fonts: { heading: 'Cormorant Garamond', body: 'Inter' },
    radius: 'sm',
    buttonStyle: 'solid',
    ornament: 'seal',
    texture: 'paper',
    motion: { entrance: 'rise', envelope: 'seal' },
  })

  it('aplica só as sobreposições definidas', () => {
    const t = resolveThemeTokens(base, { colors: { primary: '#000000' }, radius: 'lg' })
    expect(t.colors.primary).toBe('#000000')
    expect(t.colors.accent).toBe('#b8955a')
    expect(t.radius).toBe('lg')
    expect(t.fonts).toEqual(base.fonts)
  })
})
