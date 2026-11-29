'use client'

import { useTranslations } from 'next-intl'
import { useActionState } from 'react'

import { Button } from '@/components/ui/button'

import { saveEventSettings, type SettingsState } from './actions'

export function SettingsPanel({
  slug,
  notify,
  digest,
  emailActive,
}: {
  slug: string
  /** null = funcionalidade fora do pacote (não se mostra). */
  notify: boolean | null
  digest: boolean | null
  emailActive: boolean
}) {
  const t = useTranslations('admin.settings')
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveEventSettings, {
    status: 'idle',
  })
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />
      {notify !== null ? (
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="notify_each_response"
            defaultChecked={notify}
            className="mt-0.5 size-4 accent-primary"
          />
          {t('notify')}
        </label>
      ) : null}
      {digest !== null ? (
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            name="daily_digest"
            defaultChecked={digest}
            className="mt-0.5 size-4 accent-primary"
          />
          {t('digest')}
        </label>
      ) : null}
      {!emailActive ? <p className="text-xs text-muted-foreground">{t('emailOff')}</p> : null}
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending}>
          {t('save')}
        </Button>
        {state.status === 'ok' ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('saved')}
          </p>
        ) : null}
      </div>
    </form>
  )
}
