import { describe, expect, it } from 'vitest'

import { FALLBACK_TOKENS } from '@/features/invite/context'
import { contrastChecks, diffTokens } from '@/features/themes/diff'
import { resolveThemeTokens } from '@/features/themes/schema'

describe('ajustes ao tema', () => {
  it('guarda só o que mudou e volta a dar o mesmo resultado', () => {
    const edited = {
      ...FALLBACK_TOKENS,
      colors: { ...FALLBACK_TOKENS.colors, primary: '#1D4ED8' },
      fonts: { ...FALLBACK_TOKENS.fonts, heading: 'Fraunces' },
      radius: 'lg' as const,
    }
    const diff = diffTokens(FALLBACK_TOKENS, edited)
    expect(diff).toEqual({
      colors: { primary: '#1D4ED8' },
      fonts: { heading: 'Fraunces' },
      radius: 'lg',
    })
    expect(resolveThemeTokens(FALLBACK_TOKENS, diff)).toEqual(edited)
    expect(diffTokens(FALLBACK_TOKENS, FALLBACK_TOKENS)).toEqual({})
  })

  it('assinala contraste insuficiente', () => {
    expect(contrastChecks(FALLBACK_TOKENS).every((c) => c.ok)).toBe(true)
    const low = { ...FALLBACK_TOKENS, colors: { ...FALLBACK_TOKENS.colors, muted: '#CCCCCC' } }
    expect(
      contrastChecks(low)
        .filter((c) => !c.ok)
        .map((c) => c.id),
    ).toEqual(['muted-bg', 'muted-surface'])
  })
})
