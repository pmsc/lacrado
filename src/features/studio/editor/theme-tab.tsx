'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { diffTokens } from '@/features/themes/diff'
import { resolveThemeTokens, type ThemeOverrides } from '@/features/themes/schema'
import { pickLocalized } from '@/lib/i18n/localized'

import { saveTheme, saveThemeRecord } from '../actions'
import type { EditorEvent, StudioTheme } from '../data'
import { STUDIO_INPUT } from '../field-editor'
import { TokenEditor } from '../token-editor'
import { SaveIndicator } from './event-editor'
import { useAutosave } from './use-autosave'

function Swatches({ theme }: { theme: StudioTheme }) {
  const c = theme.tokens.colors
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[c.background, c.primary, c.text, c.accent].map((color, i) => (
        <span key={i} className="size-4 rounded-full border" style={{ background: color }} />
      ))}
    </span>
  )
}

/** Tema do convite: tema base + ajustes (overrides) + guardar como tema personalizado. */
export function ThemeTab({
  event,
  themes,
  onSaved,
}: {
  event: EditorEvent
  themes: StudioTheme[]
  onSaved: () => void
}) {
  const t = useTranslations('studio.theme')
  const available = themes.filter(
    (th) =>
      th.eventTypeId === event.eventTypeId || th.eventTypeId === null || th.id === event.themeId,
  )
  const [state, setState] = useState<{ themeId: string | null; overrides: ThemeOverrides }>({
    themeId: event.themeId ?? available[0]?.id ?? null,
    overrides: event.themeOverrides,
  })
  const [customName, setCustomName] = useState('')
  const [message, setMessage] = useState('')
  const base = themes.find((th) => th.id === state.themeId) ?? available[0]
  const resolved = base ? resolveThemeTokens(base.tokens, state.overrides) : null
  const canAdjust = event.features.theme_level !== 'single'
  const status = useAutosave(state, (s) => saveTheme(event.id, s), { onSaved })

  return (
    <div className="space-y-6">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">{t('base')}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {available.map((th) => (
            <label
              key={th.id}
              className="flex cursor-pointer items-center gap-3 rounded-md border bg-card p-3 has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary/30"
            >
              <input
                type="radio"
                name="tema"
                className="accent-primary"
                checked={state.themeId === th.id}
                onChange={() => setState({ themeId: th.id, overrides: {} })}
              />
              <span className="grid">
                <span
                  className="text-sm font-medium"
                  style={{ fontFamily: th.tokens.fonts.heading }}
                >
                  {pickLocalized(th.name, 'pt')}
                </span>
                <span className="text-xs text-muted-foreground">
                  {th.tokens.fonts.heading} · {th.tokens.fonts.body}
                  {th.eventTypeId === null ? ` · ${t('universal')}` : ''}
                </span>
              </span>
              <span className="ml-auto">
                <Swatches theme={th} />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {resolved && base ? (
        canAdjust ? (
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{t('overrides')}</h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setState((s) => ({ ...s, overrides: {} }))}
              >
                {t('reset')}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{t('overridesHelp')}</p>
            <TokenEditor
              tokens={resolved}
              onChange={(next) =>
                setState((s) => ({ ...s, overrides: diffTokens(base.tokens, next) }))
              }
            />
            {event.features.theme_level === 'custom' ? (
              <div className="flex flex-wrap items-end gap-2 border-t pt-4">
                <label className="grid gap-1 text-sm">
                  {t('themeName')}
                  <input
                    className={STUDIO_INPUT}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                  />
                </label>
                <Button
                  type="button"
                  variant="outline"
                  disabled={customName.trim().length < 2}
                  onClick={async () => {
                    const slug = `${event.slug}-${customName}`
                      .normalize('NFD')
                      .replace(/\p{Diacritic}/gu, '')
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '')
                      .slice(0, 60)
                    const result = await saveThemeRecord({
                      slug,
                      name: { pt: customName.trim() },
                      event_type_id: event.eventTypeId,
                      tokens: resolved,
                      is_custom: true,
                    })
                    if (result.ok && result.id) {
                      setState({ themeId: result.id, overrides: {} })
                      setMessage(t('savedAsTheme', { name: customName.trim() }))
                    } else setMessage(result.ok ? '' : result.error)
                  }}
                >
                  {t('saveAsTheme')}
                </Button>
                {message ? (
                  <p role="status" className="text-xs text-muted-foreground">
                    {message}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
        ) : (
          <p className="text-sm text-muted-foreground">{t('notInPackage')}</p>
        )
      ) : null}
      <SaveIndicator status={status} />
    </div>
  )
}
