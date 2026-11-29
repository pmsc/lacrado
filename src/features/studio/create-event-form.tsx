'use client'

import { useTranslations } from 'next-intl'
import { useActionState, useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { pickLocalized } from '@/lib/i18n/localized'

import { checkSlug, createEvent, type CreateState } from './actions'
import { STUDIO_INPUT } from './field-editor'

type TypeOption = {
  id: string
  slug: string
  name: Record<string, string>
  description: Record<string, string>
}
type PackageOption = {
  id: string
  slug: string
  name: Record<string, string>
  maxLocales: number | null
}

function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' e ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
}

/** Assistente de criação: 1) tipo de evento, 2) dados básicos → cria o rascunho. */
export function CreateEventForm({
  types,
  packages,
  inviteBase,
}: {
  types: TypeOption[]
  packages: PackageOption[]
  inviteBase: string
}) {
  const t = useTranslations('studio.create')
  const [state, action, pending] = useActionState<CreateState, FormData>(createEvent, {})
  const [typeId, setTypeId] = useState('')
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [slugTouched, setSlugTouched] = useState(false)
  const [slugState, setSlugState] = useState<'idle' | 'ok' | 'taken' | 'invalid'>('idle')
  const [packageId, setPackageId] = useState(
    packages.find((p) => p.slug === 'premium')?.id ?? packages[0]?.id ?? '',
  )
  const maxLocales = packages.find((p) => p.id === packageId)?.maxLocales ?? 1

  const effectiveSlug = slugTouched ? slug : slugify(title)
  useEffect(() => {
    if (!effectiveSlug) return
    let cancelled = false
    const timer = setTimeout(async () => {
      const result = await checkSlug(effectiveSlug)
      if (!cancelled) setSlugState(!result.valid ? 'invalid' : result.available ? 'ok' : 'taken')
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [effectiveSlug])

  return (
    <form action={action} className="grid gap-8">
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-serif text-2xl font-semibold">{t('step1')}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {types.map((type) => (
            <label
              key={type.id}
              className="flex cursor-pointer flex-col gap-1 rounded-lg border bg-card p-4 has-[:checked]:border-primary has-[:checked]:ring-2 has-[:checked]:ring-primary/30"
            >
              <span className="flex items-center gap-2 font-medium">
                <input
                  type="radio"
                  name="typeId"
                  value={type.id}
                  required
                  checked={typeId === type.id}
                  onChange={() => setTypeId(type.id)}
                  className="accent-primary"
                />
                {pickLocalized(type.name, 'pt')}
              </span>
              <span className="text-xs text-muted-foreground">
                {type.slug === 'personalizado'
                  ? t('custom')
                  : pickLocalized(type.description, 'pt')}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:max-w-xl">
        <legend className="mb-2 font-serif text-2xl font-semibold">{t('step2')}</legend>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('internalName')}
          <Input
            name="title"
            required
            minLength={2}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <span className="text-xs font-normal text-muted-foreground">{t('internalNameHelp')}</span>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('slug')}
          <Input
            name="slug"
            required
            value={effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(slugify(e.target.value))
            }}
            aria-describedby="slug-estado"
          />
          <span
            id="slug-estado"
            className="text-xs font-normal text-muted-foreground"
            aria-live="polite"
          >
            {t('slugHelp', { example: `${inviteBase}/${effectiveSlug || '…'}` })}{' '}
            {slugState === 'taken' ? (
              <strong className="text-destructive">{t('slugTaken')}</strong>
            ) : null}
            {slugState === 'invalid' ? (
              <strong className="text-destructive">{t('slugInvalid')}</strong>
            ) : null}
            {slugState === 'ok' && effectiveSlug ? <strong>{t('slugOk')}</strong> : null}
          </span>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('startsAt')}
          <Input type="datetime-local" name="startsAt" />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('package')}
          <select
            name="packageId"
            className={STUDIO_INPUT}
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
          >
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {pickLocalized(p.name, 'pt')}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="grid gap-1.5 text-sm">
          <legend className="font-medium">{t('locales')}</legend>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="locales"
              value="pt"
              defaultChecked
              className="accent-primary"
            />{' '}
            Português
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              name="locales"
              value="en"
              disabled={maxLocales === 1}
              className="accent-primary"
            />{' '}
            English
          </label>
        </fieldset>
        {state.error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {state.error === 'slugTaken' ? t('slugTaken') : `${t('error')} (${state.error})`}
          </p>
        ) : null}
        <Button
          type="submit"
          disabled={pending || slugState === 'taken' || slugState === 'invalid'}
          className="justify-self-start"
        >
          {pending ? t('creating') : t('create')}
        </Button>
      </fieldset>
    </form>
  )
}
