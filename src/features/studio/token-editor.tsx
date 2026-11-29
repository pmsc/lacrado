'use client'

import { useTranslations } from 'next-intl'

import { THEME_FONT_FAMILIES } from '@/features/themes/font-families'
import { contrastChecks } from '@/features/themes/diff'
import type { ThemeTokens } from '@/features/themes/schema'

import { STUDIO_INPUT } from './field-editor'

const COLOR_KEYS = ['background', 'surface', 'text', 'muted', 'primary', 'accent'] as const
const OPTIONS = {
  radius: ['none', 'sm', 'md', 'lg', 'full'],
  buttonStyle: ['solid', 'outline', 'pill'],
  ornament: ['none', 'seal', 'floral', 'botanical', 'geometric', 'confetti'],
  texture: ['none', 'paper', 'linen', 'grain'],
} as const

/** Editor de design tokens com verificação de contraste AA em tempo real. */
export function TokenEditor({
  tokens,
  onChange,
}: {
  tokens: ThemeTokens
  onChange: (next: ThemeTokens) => void
}) {
  const t = useTranslations('studio.theme')
  const checks = contrastChecks(tokens)
  const setColor = (key: (typeof COLOR_KEYS)[number], value: string) =>
    /^#[0-9a-fA-F]{6}$/.test(value) &&
    onChange({ ...tokens, colors: { ...tokens.colors, [key]: value.toUpperCase() } })

  return (
    <div className="grid gap-5">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">{t('colors')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {COLOR_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <input
                type="color"
                value={tokens.colors[key]}
                onChange={(e) => setColor(key, e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border"
                aria-label={t(`color.${key}`)}
              />
              <input
                className={`${STUDIO_INPUT} w-28 font-mono`}
                defaultValue={tokens.colors[key]}
                key={tokens.colors[key]}
                onBlur={(e) => setColor(key, e.target.value)}
                aria-label={`${t(`color.${key}`)} (hex)`}
              />
              <span>{t(`color.${key}`)}</span>
            </label>
          ))}
        </div>
        <ul className="mt-2 grid gap-1 text-xs" aria-live="polite" data-testid="contrast-checks">
          {checks.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <span
                className="inline-flex h-6 min-w-10 items-center justify-center rounded px-1 font-semibold"
                style={{ color: c.fg, background: c.bg }}
              >
                Aa
              </span>
              <span className={c.ok ? 'text-muted-foreground' : 'font-semibold text-destructive'}>
                {c.ok
                  ? t('contrastOk', { ratio: c.ratio.toFixed(1) })
                  : t('contrastLow', { ratio: c.ratio.toFixed(1) })}
              </span>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-1 text-sm font-semibold">{t('fonts')}</legend>
        {(['heading', 'body'] as const).map((key) => (
          <label key={key} className="grid gap-1 text-sm">
            {t(key)}
            <select
              className={STUDIO_INPUT}
              value={tokens.fonts[key]}
              onChange={(e) =>
                onChange({ ...tokens, fonts: { ...tokens.fonts, [key]: e.target.value } })
              }
            >
              {THEME_FONT_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(OPTIONS) as (keyof typeof OPTIONS)[]).map((key) => (
          <label key={key} className="grid gap-1 text-sm">
            {t(key)}
            <select
              className={STUDIO_INPUT}
              value={tokens[key]}
              onChange={(e) => onChange({ ...tokens, [key]: e.target.value })}
            >
              {OPTIONS[key].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label className="grid gap-1 text-sm">
          {t('entrance')}
          <select
            className={STUDIO_INPUT}
            value={tokens.motion.entrance}
            onChange={(e) =>
              onChange({
                ...tokens,
                motion: {
                  ...tokens.motion,
                  entrance: e.target.value as ThemeTokens['motion']['entrance'],
                },
              })
            }
          >
            {['none', 'fade', 'rise'].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          {t('envelope')}
          <select
            className={STUDIO_INPUT}
            value={tokens.motion.envelope}
            onChange={(e) =>
              onChange({
                ...tokens,
                motion: {
                  ...tokens.motion,
                  envelope: e.target.value as ThemeTokens['motion']['envelope'],
                },
              })
            }
          >
            {['none', 'envelope', 'seal'].map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
