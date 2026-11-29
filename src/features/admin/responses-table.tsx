'use client'

import { useTranslations } from 'next-intl'
import { useActionState, useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DynamicFields, type FieldClasses } from '@/features/forms/fields'
import type { FieldDefinition } from '@/features/forms/schema'
import { pickLocalized } from '@/lib/i18n/localized'

import { deleteAdminResponse, saveAdminResponse, type AdminFormState } from './actions'
import {
  applyFilters,
  cellText,
  DEFAULT_FILTERS,
  filtersFromParams,
  filtersToParams,
  type Filters,
  type ResponseRow,
} from './responses'

type FormInfo = { key: string; title: string; fields: FieldDefinition[] }

type Props = {
  slug: string
  forms: FormInfo[]
  rows: Record<string, ResponseRow[]>
  canEdit: boolean
  exports: { excel: boolean; pdf: boolean }
  locale?: string
}

const ADMIN_FIELD_CLASSES: FieldClasses = {
  field: 'grid gap-1.5 border-0 p-0 m-0 min-w-0',
  label: 'text-sm font-medium',
  help: 'text-xs text-muted-foreground',
  input:
    'w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive',
  choice: 'flex items-center gap-2 py-1 text-sm [&_input]:size-4 [&_input]:accent-primary',
  error: 'text-sm text-destructive',
}

const dateFormat = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Lisbon',
})

export function ResponsesTable({ slug, forms, rows, canEdit, exports, locale = 'pt' }: Props) {
  const t = useTranslations('admin')
  const [formKey, setFormKey] = useState(forms[0]?.key ?? '')
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [editing, setEditing] = useState<ResponseRow | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ResponseRow | null>(null)

  // Filtros no URL (partilháveis e iguais aos da exportação).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- estado inicial vindo do URL
    setFilters(filtersFromParams(params))
    const key = params.get('form')
    if (key && forms.some((f) => f.key === key)) setFormKey(key)
  }, [forms])
  useEffect(() => {
    const params = filtersToParams(filters)
    if (forms.length > 1) params.set('form', formKey)
    const query = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
  }, [filters, formKey, forms.length])

  const form = forms.find((f) => f.key === formKey) ?? forms[0]
  const all = useMemo(() => (form ? (rows[form.key] ?? []) : []), [rows, form])
  const schema = useMemo(() => ({ version: 1 as const, fields: form?.fields ?? [] }), [form])
  const shown = useMemo(
    () => applyFilters(all, schema, filters, locale),
    [all, schema, filters, locale],
  )
  if (!form) return <p className="text-muted-foreground">{t('table.empty')}</p>

  const optionFields = form.fields.filter(
    (f) => (f.type === 'select' || f.type === 'multiselect') && f.key !== 'attending',
  )
  const hasAttending = form.fields.some((f) => f.key === 'attending')
  const exportQuery = (format: 'xlsx' | 'pdf') => {
    const params = filtersToParams(filters)
    params.set('form', form.key)
    params.set('format', format)
    return `/api/export/${slug}?${params.toString()}`
  }
  const yesNo = { yes: 'Sim', no: 'Não' }
  const sortButton = (key: string, label: string) => {
    const active = filters.sort === key
    return (
      <button
        type="button"
        className="inline-flex items-center gap-1 font-medium hover:underline"
        onClick={() =>
          setFilters((f) => ({ ...f, sort: key, dir: active && f.dir === 'asc' ? 'desc' : 'asc' }))
        }
        aria-label={t('table.sortBy', { field: label })}
      >
        {label}
        <span aria-hidden="true" className="text-muted-foreground">
          {active ? (filters.dir === 'asc' ? '↑' : '↓') : '↕'}
        </span>
      </button>
    )
  }
  const filtered =
    filters.q !== '' || filters.attending !== 'all' || Object.values(filters.options).some(Boolean)

  return (
    <div className="space-y-4">
      {forms.length > 1 ? (
        <label className="grid gap-1.5 text-sm font-medium sm:max-w-xs">
          {t('table.form')}
          <select
            className={ADMIN_FIELD_CLASSES.input}
            value={form.key}
            onChange={(e) => setFormKey(e.target.value)}
          >
            {forms.map((f) => (
              <option key={f.key} value={f.key}>
                {f.title}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]" role="search">
        <label className="grid gap-1.5 text-sm font-medium">
          {t('table.search')}
          <Input
            type="search"
            value={filters.q}
            placeholder={t('table.searchPlaceholder')}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
          />
        </label>
        {hasAttending ? (
          <label className="grid gap-1.5 text-sm font-medium">
            {t('table.attending')}
            <select
              className={ADMIN_FIELD_CLASSES.input}
              value={filters.attending}
              onChange={(e) =>
                setFilters((f) => ({ ...f, attending: e.target.value as Filters['attending'] }))
              }
            >
              <option value="all">{t('table.all')}</option>
              <option value="yes">{t('table.yes')}</option>
              <option value="no">{t('table.no')}</option>
              <option value="unknown">{t('table.unknown')}</option>
            </select>
          </label>
        ) : null}
        {optionFields.map((field) => (
          <label key={field.key} className="grid gap-1.5 text-sm font-medium">
            {pickLocalized(field.label, locale)}
            <select
              className={ADMIN_FIELD_CLASSES.input}
              value={filters.options[field.key] ?? ''}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  options: { ...f.options, [field.key]: e.target.value },
                }))
              }
            >
              <option value="">{t('table.any')}</option>
              {field.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {pickLocalized(o.label, locale)}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className="text-sm text-muted-foreground"
          aria-live="polite"
          data-testid="responses-count"
        >
          {t('table.count', { shown: shown.length, total: all.length })}
          {filtered ? (
            <Button variant="link" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
              {t('table.clear')}
            </Button>
          ) : null}
        </p>
        <div className="flex flex-wrap gap-2">
          {canEdit ? (
            <Button type="button" onClick={() => setEditing('new')}>
              {t('table.add')}
            </Button>
          ) : null}
          {exports.excel ? (
            <Button asChild variant="outline">
              <a href={exportQuery('xlsx')} download>
                {t('export.excel')}
              </a>
            </Button>
          ) : null}
          {exports.pdf ? (
            <Button asChild variant="outline">
              <a href={exportQuery('pdf')} download>
                {t('export.pdf')}
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      {all.length === 0 || shown.length === 0 ? (
        <p className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
          {all.length === 0 ? t('table.empty') : t('table.noMatches')}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t('table.title')}</caption>
            <thead className="bg-muted/60">
              <tr>
                {form.fields.map((f) => (
                  <th
                    key={f.key}
                    scope="col"
                    className="px-3 py-2 whitespace-nowrap"
                    aria-sort={
                      filters.sort === f.key
                        ? filters.dir === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    }
                  >
                    {sortButton(f.key, pickLocalized(f.label, locale))}
                  </th>
                ))}
                <th
                  scope="col"
                  className="px-3 py-2 whitespace-nowrap"
                  aria-sort={
                    filters.sort === 'created_at'
                      ? filters.dir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : undefined
                  }
                >
                  {sortButton('created_at', t('table.received'))}
                </th>
                {canEdit ? (
                  <th scope="col" className="px-3 py-2">
                    <span className="sr-only">{t('table.actions')}</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id} className="border-t align-top" data-testid="response-row">
                  {form.fields.map((f) => (
                    <td key={f.key} className="max-w-64 min-w-28 px-3 py-2 break-words">
                      {cellText(f, row, locale, yesNo)}
                    </td>
                  ))}
                  <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">
                    {dateFormat.format(new Date(row.created_at))}
                    {row.origin === 'admin' ? ` · ${t('table.originAdmin')}` : ''}
                  </td>
                  {canEdit ? (
                    <td className="px-3 py-2 whitespace-nowrap">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(row)}>
                        {t('table.edit')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => setDeleting(row)}
                      >
                        {t('table.delete')}
                      </Button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing ? (
        <EditorDialog
          key={editing === 'new' ? 'new' : editing.id}
          slug={slug}
          form={form}
          row={editing === 'new' ? null : editing}
          locale={locale}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <DeleteDialog slug={slug} row={deleting} onClose={() => setDeleting(null)} />
      ) : null}
    </div>
  )
}

function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const handle = () => closeRef.current()
    dialog.addEventListener('close', handle)
    return () => dialog.removeEventListener('close', handle)
  }, [])
  return ref
}

function EditorDialog({
  slug,
  form,
  row,
  locale,
  onClose,
}: {
  slug: string
  form: FormInfo
  row: ResponseRow | null
  locale: string
  onClose: () => void
}) {
  const t = useTranslations('admin.editor')
  const ref = useModal(onClose)
  const [state, action, pending] = useActionState<AdminFormState, FormData>(saveAdminResponse, {
    status: 'idle',
  })
  useEffect(() => {
    if (state.status === 'ok') ref.current?.close()
  }, [state, ref])

  const error = state.status === 'error' ? state : null
  return (
    <dialog
      ref={ref}
      aria-labelledby="editor-titulo"
      className="m-auto w-[min(92vw,36rem)] rounded-xl border bg-card p-0 text-card-foreground shadow-xl backdrop:bg-black/40"
    >
      <form action={action} className="grid max-h-[85vh] gap-4 overflow-y-auto p-6">
        <h2 id="editor-titulo" className="font-serif text-3xl font-semibold">
          {row ? t('editTitle') : t('addTitle')}
        </h2>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="form_key" value={form.key} />
        {row ? <input type="hidden" name="id" value={row.id} /> : null}
        <DynamicFields
          fields={form.fields}
          locale={locale}
          initial={row?.data}
          errors={error?.fields}
          labels={{ required: t('required'), invalid: t('invalid'), optional: t('optional') }}
          classes={ADMIN_FIELD_CLASSES}
          idPrefix="admin"
        />
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error.error === 'invalid'
              ? t('fixErrors')
              : error.error === 'forbidden'
                ? t('forbidden')
                : t('unknown')}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => ref.current?.close()}>
            {t('cancel')}
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? t('saving') : t('save')}
          </Button>
        </div>
      </form>
    </dialog>
  )
}

function DeleteDialog({
  slug,
  row,
  onClose,
}: {
  slug: string
  row: ResponseRow
  onClose: () => void
}) {
  const t = useTranslations('admin.delete')
  const ref = useModal(onClose)
  const name = typeof row.data.name === 'string' && row.data.name ? row.data.name : '—'
  return (
    <dialog
      ref={ref}
      aria-labelledby="apagar-titulo"
      className="m-auto w-[min(92vw,28rem)] rounded-xl border bg-card p-6 text-card-foreground shadow-xl backdrop:bg-black/40"
    >
      <form
        action={async (formData) => {
          await deleteAdminResponse(formData)
          ref.current?.close()
        }}
        className="grid gap-4"
      >
        <h2 id="apagar-titulo" className="font-serif text-2xl font-semibold">
          {t('title')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('body', { name })}</p>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="id" value={row.id} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => ref.current?.close()}>
            {t('cancel')}
          </Button>
          <Button type="submit" variant="destructive">
            {t('confirm')}
          </Button>
        </div>
      </form>
    </dialog>
  )
}
