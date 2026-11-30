'use client'

import Script from 'next/script'
import { useTranslations } from 'next-intl'
import { startTransition, useActionState, useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { HONEYPOT_FIELD_NAME, STARTED_FIELD_NAME } from '@/features/forms/spam-fields'
import { Link } from '@/i18n/navigation'

import { submitLead, type LeadState } from './lead-action'

const INPUT =
  'w-full min-w-0 rounded-md border border-input bg-card px-3 py-2.5 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive'

export function LeadForm({
  locale,
  eventTypes,
  packages,
  turnstileSiteKey,
}: {
  locale: string
  eventTypes: { slug: string; name: string }[]
  packages: { slug: string; name: string }[]
  turnstileSiteKey: string | null
}) {
  const t = useTranslations('site.contact')
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLead, {
    status: 'idle',
  })
  const [started, setStarted] = useState('')
  const [pkg, setPkg] = useState('')
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- anti-spam e pacote vindo de ?pacote=
    setStarted(String(Date.now()))
    setPkg(new URLSearchParams(window.location.search).get('pacote') ?? '')
  }, [])

  if (state.status === 'ok') {
    return (
      <div role="status" className="rounded-2xl border bg-card p-8 text-center">
        <p className="font-serif text-4xl font-semibold text-primary">{t('successTitle')}</p>
        <p className="mt-3 text-muted-foreground">{t('successBody')}</p>
      </div>
    )
  }
  const error = state.status === 'error' ? state : null
  const invalid = (field: string) => (error?.fields?.includes(field) ? true : undefined)
  const optional = <span className="font-normal text-muted-foreground"> ({t('optional')})</span>

  return (
    <form
      // Envio manual: com `action=` o React 19 limpava os campos depois de um erro.
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
      className="grid gap-5 rounded-2xl border bg-card p-6 sm:p-8"
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name={STARTED_FIELD_NAME} value={started} />
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name={HONEYPOT_FIELD_NAME} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          {t('name')}
          <input
            name="name"
            required
            minLength={2}
            autoComplete="name"
            className={INPUT}
            aria-invalid={invalid('name')}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('email')}
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className={INPUT}
            aria-invalid={invalid('email')}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>
            {t('phone')}
            {optional}
          </span>
          <input
            name="phone"
            type="tel"
            autoComplete="tel"
            className={INPUT}
            aria-invalid={invalid('phone')}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>
            {t('eventDate')}
            {optional}
          </span>
          <input
            name="eventDate"
            type="date"
            className={INPUT}
            aria-invalid={invalid('eventDate')}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>
            {t('eventType')}
            {optional}
          </span>
          <select name="eventType" className={INPUT} defaultValue="">
            <option value="">—</option>
            {eventTypes.map((ty) => (
              <option key={ty.slug} value={ty.slug}>
                {ty.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>
            {t('package')}
            {optional}
          </span>
          <select
            name="package"
            className={INPUT}
            value={pkg}
            onChange={(e) => setPkg(e.target.value)}
          >
            <option value="">{t('packageUnsure')}</option>
            {packages.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        {t('message')}
        <textarea
          name="message"
          required
          minLength={5}
          rows={5}
          placeholder={t('messagePlaceholder')}
          className={INPUT}
          aria-invalid={invalid('message')}
        />
      </label>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 accent-primary" />
        <span>
          {t('consent')}{' '}
          <Link href="/privacidade" className="underline underline-offset-4">
            {t('privacy')}
          </Link>
        </span>
      </label>
      {turnstileSiteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="lazyOnload"
          />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-language={locale} />
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`errors.${error.error}`)}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        className="justify-self-start rounded-full px-8"
        disabled={pending || !started}
      >
        {pending ? t('submitting') : t('submit')}
      </Button>
    </form>
  )
}
