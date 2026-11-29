import { contrastRatio, readableOn } from './css'
import type { ThemeOverrides, ThemeTokens } from './schema'

/** Só o que difere do tema base (o que se guarda em `events.theme_overrides`). */
export function diffTokens(base: ThemeTokens, edited: ThemeTokens): ThemeOverrides {
  const out: ThemeOverrides = {}
  const colors = Object.fromEntries(
    Object.entries(edited.colors).filter(
      ([k, v]) => base.colors[k as keyof ThemeTokens['colors']] !== v,
    ),
  )
  if (Object.keys(colors).length) out.colors = colors
  const fonts = Object.fromEntries(
    Object.entries(edited.fonts).filter(
      ([k, v]) => base.fonts[k as keyof ThemeTokens['fonts']] !== v,
    ),
  )
  if (Object.keys(fonts).length) out.fonts = fonts
  const motion = Object.fromEntries(
    Object.entries(edited.motion).filter(
      ([k, v]) => base.motion[k as keyof ThemeTokens['motion']] !== v,
    ),
  )
  if (Object.keys(motion).length) out.motion = motion
  for (const key of ['radius', 'buttonStyle', 'ornament', 'texture'] as const) {
    if (edited[key] !== base[key]) (out as Record<string, unknown>)[key] = edited[key]
  }
  return out
}

/** Pares de cores que têm de cumprir AA (4,5:1), como no teste do catálogo. */
export function contrastChecks(tokens: ThemeTokens) {
  const c = tokens.colors
  return [
    { id: 'text-bg', fg: c.text, bg: c.background, ratio: contrastRatio(c.text, c.background) },
    { id: 'text-surface', fg: c.text, bg: c.surface, ratio: contrastRatio(c.text, c.surface) },
    { id: 'muted-bg', fg: c.muted, bg: c.background, ratio: contrastRatio(c.muted, c.background) },
    { id: 'muted-surface', fg: c.muted, bg: c.surface, ratio: contrastRatio(c.muted, c.surface) },
    {
      id: 'primary-bg',
      fg: c.primary,
      bg: c.background,
      ratio: contrastRatio(c.primary, c.background),
    },
    {
      id: 'button',
      fg: readableOn(c.primary),
      bg: c.primary,
      ratio: contrastRatio(readableOn(c.primary), c.primary),
    },
  ].map((check) => ({ ...check, ok: check.ratio >= 4.5 }))
}
