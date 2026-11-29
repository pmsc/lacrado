'use client'

import { useTranslations } from 'next-intl'
import { useId } from 'react'

import { Button } from '@/components/ui/button'
import type { FieldDefinition } from '@/features/forms/schema'
import { pickLocalized } from '@/lib/i18n/localized'

import { ImageUpload } from './image-upload'

/**
 * Editor de valores (Studio) a partir de um FieldSchema: detalhes do convite e
 * conteúdo dos blocos. Ao contrário do formulário público, é controlado em JSON e
 * suporta todos os tipos: textos traduzíveis, local, imagem, galeria e repetidores.
 */

export const STUDIO_INPUT =
  'w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

type Value = Record<string, unknown>

type Props = {
  fields: FieldDefinition[]
  value: Value
  onChange: (next: Value) => void
  /** Línguas do convite: com mais de uma, os textos ficam `{ pt, en }`. */
  locales: string[]
  eventId: string
  idPrefix?: string
}

const TEXT_TYPES = new Set(['text', 'textarea', 'richtext'])

export function FieldEditor({ fields, value, onChange, locales, eventId, idPrefix = 'f' }: Props) {
  const set = (key: string, v: unknown) => onChange({ ...value, [key]: v })
  return (
    <div className="grid gap-5">
      {fields.map((field) => (
        <FieldControl
          key={field.key}
          field={field}
          value={value[field.key]}
          onChange={(v) => set(field.key, v)}
          locales={locales}
          eventId={eventId}
          id={`${idPrefix}-${field.key}`}
        />
      ))}
    </div>
  )
}

function FieldControl({
  field,
  value,
  onChange,
  locales,
  eventId,
  id,
}: {
  field: FieldDefinition
  value: unknown
  onChange: (v: unknown) => void
  locales: string[]
  eventId: string
  id: string
}) {
  const t = useTranslations('studio.fields')
  const label = pickLocalized(field.label, 'pt')
  const help = field.help ? pickLocalized(field.help, 'pt') : ''
  const heading = (
    <span className="text-sm font-medium">
      {label}
      {field.required ? <span className="text-destructive"> *</span> : null}
    </span>
  )

  if (TEXT_TYPES.has(field.type)) {
    const multi = locales.length > 1
    const asObject: Record<string, string> =
      typeof value === 'string'
        ? { [locales[0] ?? 'pt']: value }
        : value && typeof value === 'object' && !Array.isArray(value)
          ? (value as Record<string, string>)
          : {}
    const Input = field.type === 'text' ? 'input' : 'textarea'
    return (
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5">{heading}</legend>
        {help ? <p className="text-xs text-muted-foreground">{help}</p> : null}
        {(multi ? locales : [locales[0] ?? 'pt']).map((locale) => (
          <label key={locale} className="grid gap-1">
            {multi ? (
              <span className="text-xs text-muted-foreground uppercase">{locale}</span>
            ) : (
              <span className="sr-only">{label}</span>
            )}
            <Input
              className={STUDIO_INPUT}
              rows={field.type === 'text' ? undefined : field.type === 'richtext' ? 6 : 3}
              value={
                (multi ? asObject[locale] : typeof value === 'string' ? value : asObject[locale]) ??
                ''
              }
              onChange={(e) => {
                const text = e.target.value
                if (!multi) return onChange(text)
                onChange({ ...asObject, [locale]: text })
              }}
            />
          </label>
        ))}
      </fieldset>
    )
  }

  switch (field.type) {
    case 'checkbox':
      return (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={value === true}
            onChange={(e) => onChange(e.target.checked)}
          />
          {label}
        </label>
      )
    case 'select':
      return (
        <label className="grid gap-1.5">
          {heading}
          <select
            className={STUDIO_INPUT}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value || undefined)}
          >
            <option value="">—</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {pickLocalized(o.label, 'pt')}
              </option>
            ))}
          </select>
        </label>
      )
    case 'multiselect': {
      const list = Array.isArray(value) ? (value as string[]) : []
      return (
        <fieldset className="grid gap-1">
          <legend className="mb-1">{heading}</legend>
          {field.options?.map((o) => (
            <label key={o.value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={list.includes(o.value)}
                onChange={(e) =>
                  onChange(
                    e.target.checked ? [...list, o.value] : list.filter((v) => v !== o.value),
                  )
                }
              />
              {pickLocalized(o.label, 'pt')}
            </label>
          ))}
        </fieldset>
      )
    }
    case 'image':
      return (
        <div className="grid gap-1.5">
          {heading}
          <ImageUpload
            eventId={eventId}
            value={typeof value === 'string' ? value : ''}
            onChange={(url) => onChange(url || undefined)}
            label={label}
          />
        </div>
      )
    case 'gallery':
      return <GalleryEditor label={label} value={value} onChange={onChange} eventId={eventId} />
    case 'location':
      return <LocationEditor label={label} value={value} onChange={onChange} id={id} />
    case 'repeater':
      return (
        <RepeaterEditor
          field={field}
          value={value}
          onChange={onChange}
          locales={locales}
          eventId={eventId}
          id={id}
          addLabel={t('addItem')}
        />
      )
    default: {
      const type =
        field.type === 'phone'
          ? 'tel'
          : field.type === 'datetime'
            ? 'datetime-local'
            : ['email', 'url', 'number', 'date', 'time'].includes(field.type)
              ? field.type
              : 'text'
      return (
        <label className="grid gap-1.5">
          {heading}
          {help ? <span className="text-xs text-muted-foreground">{help}</span> : null}
          <input
            type={type}
            className={STUDIO_INPUT}
            value={value === undefined || value === null ? '' : String(value)}
            min={field.min}
            max={field.max}
            onChange={(e) => {
              const v = e.target.value
              onChange(
                field.type === 'number' ? (v === '' ? undefined : Number(v)) : v || undefined,
              )
            }}
          />
        </label>
      )
    }
  }
}

function LocationEditor({
  label,
  value,
  onChange,
  id,
}: {
  label: string
  value: unknown
  onChange: (v: unknown) => void
  id: string
}) {
  const t = useTranslations('studio.fields')
  const loc = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  const set = (key: string, v: unknown) => {
    const next = { ...loc, [key]: v }
    if (v === undefined || v === '') delete next[key]
    onChange(Object.keys(next).length ? next : undefined)
  }
  return (
    <fieldset className="grid gap-2 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <label className="grid gap-1 text-xs text-muted-foreground">
        {t('placeName')}
        <input
          id={`${id}-nome`}
          className={STUDIO_INPUT}
          value={String(loc.name ?? '')}
          onChange={(e) => set('name', e.target.value)}
        />
      </label>
      <label className="grid gap-1 text-xs text-muted-foreground">
        {t('address')}
        <input
          className={STUDIO_INPUT}
          value={String(loc.address ?? '')}
          onChange={(e) => set('address', e.target.value)}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t('lat')}
          <input
            type="number"
            step="any"
            className={STUDIO_INPUT}
            value={loc.lat === undefined ? '' : String(loc.lat)}
            onChange={(e) => set('lat', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          {t('lng')}
          <input
            type="number"
            step="any"
            className={STUDIO_INPUT}
            value={loc.lng === undefined ? '' : String(loc.lng)}
            onChange={(e) => set('lng', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">{t('coordsHelp')}</p>
    </fieldset>
  )
}

function GalleryEditor({
  label,
  value,
  onChange,
  eventId,
}: {
  label: string
  value: unknown
  onChange: (v: unknown) => void
  eventId: string
}) {
  const t = useTranslations('studio.fields')
  const images = (Array.isArray(value) ? value : []).map((img) =>
    typeof img === 'string' ? { src: img } : (img as { src: string; alt?: unknown }),
  )
  const update = (next: typeof images) => onChange(next.length ? next : undefined)
  return (
    <fieldset className="grid gap-3 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      {images.map((img, i) => (
        <div
          key={`${img.src}-${i}`}
          className="grid gap-2 sm:grid-cols-[6rem_1fr_auto] sm:items-center"
        >
          <ImageUpload
            eventId={eventId}
            value={img.src}
            onChange={(src) =>
              update(
                src
                  ? images.map((x, j) => (j === i ? { ...x, src } : x))
                  : images.filter((_, j) => j !== i),
              )
            }
            label={`${label} ${i + 1}`}
          />
          <label className="grid gap-1 text-xs text-muted-foreground">
            {t('altText')}
            <input
              className={STUDIO_INPUT}
              value={typeof img.alt === 'string' ? img.alt : ''}
              onChange={(e) =>
                update(images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))
              }
            />
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => update(images.filter((_, j) => j !== i))}
          >
            {t('remove')}
          </Button>
        </div>
      ))}
      <AddImage
        eventId={eventId}
        onAdd={(src) => update([...images, { src, alt: '' }])}
        label={t('addImage')}
      />
    </fieldset>
  )
}

function AddImage({
  eventId,
  onAdd,
  label,
}: {
  eventId: string
  onAdd: (src: string) => void
  label: string
}) {
  return (
    <div className="grid gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <ImageUpload eventId={eventId} value="" onChange={(src) => src && onAdd(src)} label={label} />
    </div>
  )
}

function RepeaterEditor({
  field,
  value,
  onChange,
  locales,
  eventId,
  id,
  addLabel,
}: {
  field: FieldDefinition
  value: unknown
  onChange: (v: unknown) => void
  locales: string[]
  eventId: string
  id: string
  addLabel: string
}) {
  const t = useTranslations('studio.fields')
  const items = Array.isArray(value) ? (value as Value[]) : []
  const update = (next: Value[]) => onChange(next.length ? next : undefined)
  const legendId = useId()
  return (
    <fieldset className="grid gap-3 rounded-md border p-3" aria-labelledby={legendId}>
      <legend id={legendId} className="px-1 text-sm font-medium">
        {pickLocalized(field.label, 'pt')}
      </legend>
      {items.map((item, i) => (
        <div key={i} className="grid gap-3 rounded-md bg-muted/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">#{i + 1}</span>
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={i === 0}
                aria-label={t('moveUp')}
                onClick={() =>
                  update(
                    items.map((x, j) => (j === i - 1 ? items[i]! : j === i ? items[i - 1]! : x)),
                  )
                }
              >
                ↑
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={i === items.length - 1}
                aria-label={t('moveDown')}
                onClick={() =>
                  update(
                    items.map((x, j) => (j === i + 1 ? items[i]! : j === i ? items[i + 1]! : x)),
                  )
                }
              >
                ↓
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => update(items.filter((_, j) => j !== i))}
              >
                {t('remove')}
              </Button>
            </div>
          </div>
          <FieldEditor
            fields={field.fields ?? []}
            value={item}
            onChange={(next) => update(items.map((x, j) => (j === i ? next : x)))}
            locales={locales}
            eventId={eventId}
            idPrefix={`${id}-${i}`}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => update([...items, {}])}
      >
        {addLabel}
      </Button>
    </fieldset>
  )
}
