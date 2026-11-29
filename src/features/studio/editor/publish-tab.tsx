'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'

import { setPassword, setStatus } from '../actions'
import type { EditorEvent } from '../data'
import { STUDIO_INPUT } from '../field-editor'

const STATUSES = ['draft', 'published', 'closed', 'archived'] as const

/** Estado do convite (publicar, fechar, arquivar), password e link público. */
export function PublishTab({
  event,
  publicUrl,
  onSaved,
}: {
  event: EditorEvent
  publicUrl: string
  onSaved: () => void
}) {
  const t = useTranslations('studio')
  const [status, setStatusState] = useState(event.status)
  const [password, setPasswordValue] = useState('')
  const [message, setMessage] = useState('')
  const [pending, start] = useTransition()

  return (
    <div className="grid gap-6 sm:max-w-xl">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">{t('publish.status')}</legend>
        <p className="text-xs text-muted-foreground">{t('publish.statusHelp')}</p>
        <div className="flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <Button
              key={s}
              type="button"
              variant={status === s ? 'default' : 'outline'}
              disabled={pending}
              aria-pressed={status === s}
              onClick={() =>
                start(async () => {
                  const result = await setStatus(event.id, s)
                  if (result.ok) {
                    setStatusState(s)
                    onSaved()
                  } else setMessage(result.error)
                })
              }
            >
              {t(`status.${s}`)}
            </Button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-1 text-sm">
        <span className="font-semibold">{t('publish.link')}</span>
        <a
          href={publicUrl}
          target="_blank"
          rel="noopener"
          className="truncate text-primary underline"
          data-testid="public-link"
        >
          {publicUrl}
        </a>
      </div>

      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          start(async () => {
            const result = await setPassword(event.id, password)
            setMessage(result.ok ? t('publish.passwordSaved') : result.error)
            if (result.ok) onSaved()
          })
        }}
      >
        <label className="grid gap-1 text-sm font-semibold">
          {t('publish.password')}
          <input
            type="text"
            className={STUDIO_INPUT}
            value={password}
            onChange={(e) => setPasswordValue(e.target.value)}
            autoComplete="off"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          {event.hasPassword ? `${t('publish.passwordSet')} ` : ''}
          {t('publish.passwordHelp')}
        </p>
        <Button type="submit" variant="outline" className="justify-self-start" disabled={pending}>
          {t('publish.savePassword')}
        </Button>
      </form>
      {message ? (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      ) : null}
    </div>
  )
}
