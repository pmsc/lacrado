'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'

import { saveReminderSettings, sendRemindersNow } from './actions'

/** Lembretes por email aos convidados sem resposta (área do anfitrião). */
export function RemindersPanel({
  slug,
  enabled,
  days,
  hasDeadline,
  emailActive,
}: {
  slug: string
  enabled: boolean
  days: number
  hasDeadline: boolean
  emailActive: boolean
}) {
  const t = useTranslations('admin.reminders')
  const tg = useTranslations('admin.guests')
  const [on, setOn] = useState(enabled)
  const [before, setBefore] = useState(days)
  const [pending, start] = useTransition()
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      {!hasDeadline ? <p className="text-sm text-amber-800">{t('noDeadline')}</p> : null}
      {!emailActive ? <p className="text-sm text-amber-800">{t('emailOff')}</p> : null}
      <form
        className="flex flex-wrap items-end gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          start(async () => {
            const r = await saveReminderSettings(slug, on, before)
            setMessage(
              r.ok
                ? { text: t('saved'), error: false }
                : { text: tg(`errors.${r.error}`), error: true },
            )
          })
        }}
      >
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={on}
            onChange={(e) => setOn(e.target.checked)}
          />
          {t('enabled')}
        </label>
        <label className="grid gap-1 text-xs font-medium">
          {t('days')}
          <input
            type="number"
            min={1}
            max={30}
            value={before}
            onChange={(e) => setBefore(Number(e.target.value))}
            className="w-20 rounded-md border bg-background px-2 py-1.5 text-sm"
          />
        </label>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          {t('save')}
        </Button>
      </form>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          size="sm"
          disabled={pending || !emailActive}
          onClick={() =>
            start(async () => {
              const r = await sendRemindersNow(slug)
              setMessage(
                r.ok
                  ? { text: t('sent', { count: r.sent ?? 0 }), error: false }
                  : { text: tg(`errors.${r.error}`), error: true },
              )
            })
          }
        >
          {t('sendNow')}
        </Button>
        {message ? (
          <span
            role={message.error ? 'alert' : 'status'}
            className={`text-sm ${message.error ? 'text-destructive' : ''}`}
          >
            {message.text}
          </span>
        ) : null}
      </div>
    </div>
  )
}
