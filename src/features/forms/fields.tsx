'use client'

import { useState } from 'react'

import { pickLocalized } from '@/lib/i18n/localized'

import type { FieldDefinition } from './schema'
import type { FieldErrors } from './submission'

/**
 * Campos de um formulário dinâmico (FieldSchema), partilhados pelo RSVP público e
 * pelo admin. Os nomes dos inputs são `f_<key>` (ver valuesFromFormData). Os campos
 * com `showIf` aparecem/desaparecem conforme as respostas.
 */

export type FieldClasses = {
  field: string
  label: string
  help: string
  input: string
  choice: string
  error: string
}

type Props = {
  fields: FieldDefinition[]
  locale: string
  initial?: Record<string, unknown>
  errors?: FieldErrors
  labels: { required: string; invalid: string; optional: string }
  classes: FieldClasses
  idPrefix?: string
}

function initialValue(field: FieldDefinition, initial?: Record<string, unknown>) {
  const v = initial?.[field.key] ?? field.default
  if (field.type === 'checkbox') return v === true
  if (field.type === 'multiselect') return Array.isArray(v) ? v.map(String) : []
  return v === undefined || v === null ? '' : String(v)
}

export function DynamicFields({
  fields,
  locale,
  initial,
  errors,
  labels,
  classes,
  idPrefix = 'campo',
}: Props) {
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, initialValue(f, initial)])),
  )
  const set = (key: string, value: unknown) => setValues((v) => ({ ...v, [key]: value }))

  return fields.map((field) => {
    if (field.showIf && values[field.showIf.key] !== field.showIf.equals) return null
    const id = `${idPrefix}-${field.key}`
    const name = `f_${field.key}`
    const label = pickLocalized(field.label, locale)
    const help = field.help ? pickLocalized(field.help, locale) : ''
    const error = errors?.[field.key]
    const describedBy = [help ? `${id}-ajuda` : null, error ? `${id}-erro` : null]
      .filter(Boolean)
      .join(' ')
    const common = {
      id,
      name,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy || undefined,
      required: field.required,
    }
    const value = values[field.key]
    const labelText = (
      <>
        {label}
        {!field.required && field.type !== 'checkbox' ? (
          <span className="font-normal opacity-75"> ({labels.optional})</span>
        ) : null}
      </>
    )

    let control
    switch (field.type) {
      case 'textarea':
      case 'richtext':
        control = (
          <textarea
            {...common}
            rows={3}
            className={classes.input}
            value={String(value)}
            maxLength={field.max ?? 5000}
            onChange={(e) => set(field.key, e.target.value)}
          />
        )
        break
      case 'select':
        if ((field.options?.length ?? 0) <= 4) {
          return (
            <fieldset
              key={field.key}
              className={classes.field}
              aria-describedby={describedBy || undefined}
            >
              <legend className={classes.label}>{labelText}</legend>
              {help ? (
                <p id={`${id}-ajuda`} className={classes.help}>
                  {help}
                </p>
              ) : null}
              {field.options?.map((o) => (
                <label key={o.value} className={classes.choice}>
                  <input
                    type="radio"
                    name={name}
                    value={o.value}
                    required={field.required}
                    checked={value === o.value}
                    onChange={() => set(field.key, o.value)}
                  />
                  <span>{pickLocalized(o.label, locale)}</span>
                </label>
              ))}
              {error ? (
                <p id={`${id}-erro`} className={classes.error}>
                  {labels[error]}
                </p>
              ) : null}
            </fieldset>
          )
        }
        control = (
          <select
            {...common}
            className={classes.input}
            value={String(value)}
            onChange={(e) => set(field.key, e.target.value)}
          >
            <option value="">—</option>
            {field.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {pickLocalized(o.label, locale)}
              </option>
            ))}
          </select>
        )
        break
      case 'multiselect':
        return (
          <fieldset
            key={field.key}
            className={classes.field}
            aria-describedby={describedBy || undefined}
          >
            <legend className={classes.label}>{labelText}</legend>
            {help ? (
              <p id={`${id}-ajuda`} className={classes.help}>
                {help}
              </p>
            ) : null}
            {field.options?.map((o) => {
              const list = (value as string[]) ?? []
              return (
                <label key={o.value} className={classes.choice}>
                  <input
                    type="checkbox"
                    name={name}
                    value={o.value}
                    checked={list.includes(o.value)}
                    onChange={(e) =>
                      set(
                        field.key,
                        e.target.checked ? [...list, o.value] : list.filter((v) => v !== o.value),
                      )
                    }
                  />
                  <span>{pickLocalized(o.label, locale)}</span>
                </label>
              )
            })}
            {error ? (
              <p id={`${id}-erro`} className={classes.error}>
                {labels[error]}
              </p>
            ) : null}
          </fieldset>
        )
      case 'checkbox':
        return (
          <div key={field.key} className={classes.field}>
            <label className={classes.choice}>
              <input
                type="checkbox"
                id={id}
                name={name}
                checked={value === true}
                aria-describedby={describedBy || undefined}
                onChange={(e) => set(field.key, e.target.checked)}
              />
              <span>{label}</span>
            </label>
            {help ? (
              <p id={`${id}-ajuda`} className={classes.help}>
                {help}
              </p>
            ) : null}
            {error ? (
              <p id={`${id}-erro`} className={classes.error}>
                {labels[error]}
              </p>
            ) : null}
          </div>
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
        control = (
          <input
            {...common}
            type={type}
            className={classes.input}
            value={String(value)}
            min={field.type === 'number' ? field.min : undefined}
            max={field.type === 'number' ? field.max : undefined}
            maxLength={field.type === 'text' ? (field.max ?? 500) : undefined}
            inputMode={field.type === 'number' ? 'numeric' : undefined}
            autoComplete={
              field.key === 'name'
                ? 'name'
                : field.type === 'email'
                  ? 'email'
                  : field.type === 'phone'
                    ? 'tel'
                    : undefined
            }
            onChange={(e) => set(field.key, e.target.value)}
          />
        )
      }
    }

    return (
      <div key={field.key} className={classes.field}>
        <label htmlFor={id} className={classes.label}>
          {labelText}
        </label>
        {help ? (
          <p id={`${id}-ajuda`} className={classes.help}>
            {help}
          </p>
        ) : null}
        {control}
        {error ? (
          <p id={`${id}-erro`} className={classes.error}>
            {labels[error]}
          </p>
        ) : null}
      </div>
    )
  })
}
