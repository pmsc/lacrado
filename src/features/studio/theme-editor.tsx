'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { contrastChecks } from '@/features/themes/diff'
import type { ThemeTokens } from '@/features/themes/schema'

import { saveThemeRecord } from './actions'
import { STUDIO_INPUT } from './field-editor'
import { TokenEditor } from './token-editor'

export type ThemeDraft = {
  id?: string
  slug: string
  name: { pt: string; en?: string }
  eventTypeId: string | null
  tokens: ThemeTokens
  isActive: boolean
}

function toBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Editor de tema do catálogo, com pré-visualização ao vivo num convite à escolha. */
export function ThemeEditor({
  initial,
  types,
  events,
}: {
  initial: ThemeDraft
  types: { id: string; name: string }[]
  events: { id: string; title: string; typeId: string }[]
}) {
  const t = useTranslations('studio')
  const router = useRouter()
  const [draft, setDraft] = useState(initial)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const sameType = events.filter((e) => e.typeId === draft.eventTypeId)
  const [previewId, setPreviewId] = useState((sameType[0] ?? events[0])?.id ?? '')
  const [previewTokens, setPreviewTokens] = useState(() =>
    toBase64Url(JSON.stringify(draft.tokens)),
  )
  useEffect(() => {
    const timer = setTimeout(() => setPreviewTokens(toBase64Url(JSON.stringify(draft.tokens))), 350)
    return () => clearTimeout(timer)
  }, [draft.tokens])
  const contrastOk = contrastChecks(draft.tokens).every((c) => c.ok)
  const set = <K extends keyof ThemeDraft>(key: K, value: ThemeDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form
        className="grid gap-6"
        onSubmit={(e) => {
          e.preventDefault()
          start(async () => {
            const result = await saveThemeRecord({
              id: draft.id,
              slug: draft.slug,
              name: draft.name,
              event_type_id: draft.eventTypeId,
              tokens: draft.tokens,
              is_active: draft.isActive,
            })
            if (result.ok) {
              setMessage({ ok: true, text: t('themes.saved') })
              if (!draft.id && result.id) router.replace(`/studio/temas/${result.id}`)
            } else setMessage({ ok: false, text: t('themes.error', { details: result.error }) })
          })
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            {t('themes.namePt')}
            <input
              className={STUDIO_INPUT}
              required
              value={draft.name.pt}
              onChange={(e) => set('name', { ...draft.name, pt: e.target.value })}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('themes.nameEn')}
            <input
              className={STUDIO_INPUT}
              value={draft.name.en ?? ''}
              onChange={(e) => set('name', { ...draft.name, en: e.target.value })}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('themes.slug')}
            <input
              className={`${STUDIO_INPUT} font-mono`}
              required
              value={draft.slug}
              disabled={Boolean(draft.id)}
              onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('themes.type')}
            <select
              className={STUDIO_INPUT}
              value={draft.eventTypeId ?? ''}
              onChange={(e) => set('eventTypeId', e.target.value || null)}
            >
              <option value="">{t('theme.universal')}</option>
              {types.map((ty) => (
                <option key={ty.id} value={ty.id}>
                  {ty.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="accent-primary"
              checked={draft.isActive}
              onChange={(e) => set('isActive', e.target.checked)}
            />
            {t('themes.active')}
          </label>
        </div>
        <TokenEditor tokens={draft.tokens} onChange={(tokens) => set('tokens', tokens)} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || !contrastOk}>
            {t('themes.save')}
          </Button>
          {!contrastOk ? (
            <p className="text-sm font-medium text-destructive">{t('themes.contrastBlock')}</p>
          ) : null}
          {message ? (
            <p
              role="status"
              className={`text-sm ${message.ok ? 'text-muted-foreground' : 'font-medium text-destructive'}`}
            >
              {message.text}
            </p>
          ) : null}
        </div>
      </form>

      <aside
        className="space-y-2 xl:sticky xl:top-4 xl:self-start"
        aria-label={t('editor.preview')}
      >
        <label className="grid gap-1 text-sm font-medium">
          {t('themes.previewWith')}
          <select
            className={STUDIO_INPUT}
            value={previewId}
            onChange={(e) => setPreviewId(e.target.value)}
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </label>
        {previewId ? (
          <div className="mx-auto max-w-[400px] overflow-hidden rounded-xl border bg-white shadow-sm">
            <iframe
              title={t('editor.preview')}
              src={`/studio/pre-visualizar/${previewId}/pt?tema=${previewTokens}`}
              className="h-[78vh] w-full border-0"
              data-testid="theme-preview"
            />
          </div>
        ) : null}
      </aside>
    </div>
  )
}
