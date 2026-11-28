import type { ThemeTokens } from './schema'

/** Luminância relativa (WCAG 2.x) de uma cor `#rrggbb`. */
export function luminance(hex: string) {
  const n = hex.replace('#', '')
  const channel = (i: number) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4)
}

/** Rácio de contraste WCAG entre duas cores (1–21). */
export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

/** Cor de texto legível sobre um fundo: branco ou quase-preto, a que contrastar mais. */
export function readableOn(background: string) {
  const light = '#FFFFFF'
  const dark = '#141414'
  return contrastRatio(light, background) >= contrastRatio(dark, background) ? light : dark
}

const RADIUS: Record<ThemeTokens['radius'], string> = {
  none: '0px',
  sm: '6px',
  md: '12px',
  lg: '20px',
  full: '28px',
}

const SERIF_FALLBACK = 'Georgia, "Times New Roman", serif'
const SANS_FALLBACK = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'

/**
 * Design tokens → CSS custom properties do convite. `fontVar` devolve a variável
 * CSS da fonte carregada (next/font) para um nome de família, se existir.
 */
export function themeCssVariables(
  tokens: ThemeTokens,
  fontVar: (family: string) => string | undefined,
): Record<string, string> {
  const { colors } = tokens
  const heading = fontVar(tokens.fonts.heading)
  const body = fontVar(tokens.fonts.body)
  const pillButtons = tokens.buttonStyle === 'pill'
  return {
    '--c-bg': colors.background,
    '--c-surface': colors.surface,
    '--c-text': colors.text,
    '--c-muted': colors.muted,
    '--c-primary': colors.primary,
    '--c-on-primary': readableOn(colors.primary),
    '--c-accent': colors.accent,
    '--theme-radius-card': RADIUS[tokens.radius],
    '--theme-radius-button': pillButtons ? '999px' : RADIUS[tokens.radius],
    '--theme-heading': heading ? `var(${heading}), ${SERIF_FALLBACK}` : SERIF_FALLBACK,
    '--theme-body': body ? `var(${body}), ${SANS_FALLBACK}` : SANS_FALLBACK,
  }
}

/** Serializa as variáveis numa regra CSS (valores já validados pelo schema do tema). */
export function cssRule(selector: string, vars: Record<string, string>) {
  const body = Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')
  return `${selector}{${body}}`
}
