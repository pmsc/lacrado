import { describe, expect, it } from 'vitest'

import { contrastRatio, cssRule, readableOn, themeCssVariables } from '@/features/themes/css'
import { FALLBACK_TOKENS } from '@/features/invite/context'

describe('tokens → CSS', () => {
  it('contraste WCAG', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0)
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBe(1)
  })

  it('escolhe texto claro ou escuro sobre a cor primária', () => {
    expect(readableOn('#8E1F2F')).toBe('#FFFFFF')
    expect(readableOn('#D4AF6A')).toBe('#141414')
  })

  it('gera as variáveis do tema com as fontes carregadas', () => {
    const vars = themeCssVariables(FALLBACK_TOKENS, (f) =>
      f === 'Inter' ? '--ff-inter' : undefined,
    )
    expect(vars['--c-primary']).toBe('#8E1F2F')
    expect(vars['--c-on-primary']).toBe('#FFFFFF')
    expect(vars['--theme-body']).toMatch(/^var\(--ff-inter\), /)
    expect(vars['--theme-heading']).not.toContain('var(')
    expect(vars['--theme-radius-button']).toBe('999px')
  })

  it('serializa uma regra CSS', () => {
    expect(cssRule('html', { background: '#fff' })).toBe('html{background:#fff}')
  })
})
