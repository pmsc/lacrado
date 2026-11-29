'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { isoToLocal, localToIso } from '@/lib/dates'
import { pickLocalized } from '@/lib/i18n/localized'

import { saveBasics } from '../actions'
import type { EditorEvent } from '../data'
import { STUDIO_INPUT } from '../field-editor'
import { SaveIndicator } from './event-editor'
import { useAutosave } from './use-autosave'

const TIMEZONES = [
  'Europe/Lisbon',
  'Atlantic/Madeira',
  'Atlantic/Azores',
  'Europe/London',
  'Europe/Paris',
  'America/Sao_Paulo',
]

export function BasicsTab({
  event,
  packages,
  onSaved,
  onLocales,
}: {
  event: EditorEvent
  packages: { id: string; name: Record<string, string>; maxLocales: number | null }[]
  onSaved: () => void
  onLocales: (locales: string[]) => void
}) {
  const t = useTranslations('studio')
  const tz0 = event.timezone
  const [v, setV] = useState({
    title: event.title,
    slug: event.slug,
    startsAt: isoToLocal(event.startsAt, tz0),
    endsAt: isoToLocal(event.endsAt, tz0),
    rsvpDeadline: isoToLocal(event.rsvpDeadline, tz0),
    timezone: tz0,
    locales: event.locales,
    defaultLocale: event.defaultLocale,
    packageId: event.packageId,
  })
  const maxLocales = packages.find((p) => p.id === v.packageId)?.maxLocales ?? 1
  const status = useAutosave(
    v,
    (val) =>
      saveBasics(event.id, {
        ...val,
        startsAt: val.startsAt ? localToIso(val.startsAt, val.timezone) : null,
        endsAt: val.endsAt ? localToIso(val.endsAt, val.timezone) : null,
        rsvpDeadline: val.rsvpDeadline ? localToIso(val.rsvpDeadline, val.timezone) : null,
      }),
    {
      onSaved: () => {
        onLocales(v.locales)
        onSaved()
      },
    },
  )
  const set = <K extends keyof typeof v>(key: K, value: (typeof v)[K]) =>
    setV((s) => ({ ...s, [key]: value }))
  const locked = event.status !== 'draft'

  return (
    <div className="grid gap-4 sm:max-w-xl">
      <label className="grid gap-1.5 text-sm font-medium">
        {t('create.internalName')}
        <input
          className={STUDIO_INPUT}
          value={v.title}
          onChange={(e) => set('title', e.target.value)}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        {t('create.slug')}
        <input
          className={`${STUDIO_INPUT} font-mono`}
          value={v.slug}
          disabled={locked}
          onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
        />
        {locked ? (
          <span className="text-xs font-normal text-muted-foreground">
            {t('editor.slugLocked')}
          </span>
        ) : null}
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          {t('create.startsAt')}
          <input
            type="datetime-local"
            className={STUDIO_INPUT}
            value={v.startsAt}
            onChange={(e) => set('startsAt', e.target.value)}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('editor.endsAt')}
          <input
            type="datetime-local"
            className={STUDIO_INPUT}
            value={v.endsAt}
            onChange={(e) => set('endsAt', e.target.value)}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('editor.rsvpDeadline')}
          <input
            type="datetime-local"
            className={STUDIO_INPUT}
            value={v.rsvpDeadline}
            onChange={(e) => set('rsvpDeadline', e.target.value)}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('editor.timezone')}
          <select
            className={STUDIO_INPUT}
            value={v.timezone}
            onChange={(e) => set('timezone', e.target.value)}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz}>{tz}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="grid gap-1.5 text-sm font-medium">
        {t('create.package')}
        <select
          className={STUDIO_INPUT}
          value={v.packageId ?? ''}
          onChange={(e) => set('packageId', e.target.value || null)}
        >
          {packages.map((p) => (
            <option key={p.id} value={p.id}>
              {pickLocalized(p.name, 'pt')}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="grid gap-1.5 text-sm">
        <legend className="font-medium">{t('create.locales')}</legend>
        {[
          ['pt', 'Português'],
          ['en', 'English'],
        ].map(([code, name]) => (
          <label key={code} className="flex items-center gap-2">
            <input
              type="checkbox"
              className="accent-primary"
              checked={v.locales.includes(code!)}
              disabled={
                !v.locales.includes(code!) && maxLocales !== null && v.locales.length >= maxLocales
              }
              onChange={(e) => {
                const locales = e.target.checked
                  ? [...v.locales, code!]
                  : v.locales.filter((l) => l !== code)
                if (!locales.length) return
                setV((s) => ({
                  ...s,
                  locales,
                  defaultLocale: locales.includes(s.defaultLocale) ? s.defaultLocale : locales[0]!,
                }))
              }}
            />
            {name}
          </label>
        ))}
        {maxLocales !== null ? (
          <span className="text-xs text-muted-foreground">
            {t('editor.localesLimit', { max: maxLocales })}
          </span>
        ) : null}
      </fieldset>
      <SaveIndicator status={status} />
    </div>
  )
}
