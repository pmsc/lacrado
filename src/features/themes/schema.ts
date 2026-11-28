import { z } from 'zod'

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor em hexadecimal (#rrggbb)')

/**
 * Design tokens de um tema (themes.tokens). Aplicados como CSS variables na página
 * do convite (Fase 2). `events.theme_overrides` é um subconjunto parcial disto.
 */
export const themeTokensSchema = z.object({
  colors: z.object({
    background: color,
    surface: color,
    text: color,
    muted: color,
    primary: color,
    accent: color,
  }),
  /** Nomes de famílias do Google Fonts. */
  fonts: z.object({ heading: z.string().min(1), body: z.string().min(1) }),
  radius: z.enum(['none', 'sm', 'md', 'lg', 'full']),
  buttonStyle: z.enum(['solid', 'outline', 'pill']),
  ornament: z.enum(['none', 'seal', 'floral', 'botanical', 'geometric', 'confetti']),
  texture: z.enum(['none', 'paper', 'linen', 'grain']),
  motion: z.object({
    entrance: z.enum(['none', 'fade', 'rise']),
    envelope: z.enum(['none', 'envelope', 'seal']),
  }),
})

export type ThemeTokens = z.infer<typeof themeTokensSchema>

const { shape } = themeTokensSchema

/** Sobreposições por convite: qualquer token pode ser omitido (fica o do tema base). */
export const themeOverridesSchema = z.object({
  colors: shape.colors.partial().optional(),
  fonts: shape.fonts.partial().optional(),
  radius: shape.radius.optional(),
  buttonStyle: shape.buttonStyle.optional(),
  ornament: shape.ornament.optional(),
  texture: shape.texture.optional(),
  motion: shape.motion.partial().optional(),
})

export type ThemeOverrides = z.infer<typeof themeOverridesSchema>

/** Junta o tema base com as sobreposições do convite. */
export function resolveThemeTokens(base: ThemeTokens, overrides: ThemeOverrides = {}): ThemeTokens {
  return {
    colors: { ...base.colors, ...overrides.colors },
    fonts: { ...base.fonts, ...overrides.fonts },
    radius: overrides.radius ?? base.radius,
    buttonStyle: overrides.buttonStyle ?? base.buttonStyle,
    ornament: overrides.ornament ?? base.ornament,
    texture: overrides.texture ?? base.texture,
    motion: { ...base.motion, ...overrides.motion },
  }
}
