'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { isoToLocal, localToIso } from '@/lib/dates'

import { saveForms } from '../actions'
import type { EditorEvent, StudioForm } from '../data'
import { STUDIO_INPUT } from '../field-editor'
import { SchemaBuilder } from '../schema-builder'
import { SaveIndicator } from './event-editor'
import { useAutosave } from './use-autosave'

type FormDraft = Omit<StudioForm, 'replies' | 'id'> & { id?: string; replies?: number }

/** Formulários do convite: perguntas, prazo, vagas e vários formulários (Exclusivo). */
export function FormsTab({ event, onSaved }: { event: EditorEvent; onSaved: () => void }) {
  const t = useTranslations('studio.forms')
  const tz = event.timezone
  const [forms, setForms] = useState<FormDraft[]>(event.forms)
  const status = useAutosave(
    forms,
    async (fs) => {
      const result = await saveForms(
        event.id,
        fs.map(({ replies: _r, ...f }) => f),
      )
      // Formulários novos recebem o id da BD (as gravações seguintes atualizam-nos).
      if (result.ok && result.ids) {
        const ids = result.ids
        setForms((current) =>
          current.map((f) => (f.id || !ids[f.key] ? f : { ...f, id: ids[f.key] })),
        )
      }
      return result
    },
    { onSaved, delay: 1000 },
  )
  const update = (i: number, patch: Partial<FormDraft>) =>
    setForms((fs) => fs.map((f, j) => (j === i ? { ...f, ...patch } : f)))
  const canCustomize = event.features.custom_rsvp

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      {!canCustomize ? (
        <p className="rounded-md bg-muted p-3 text-sm">{t('customNotInPackage')}</p>
      ) : null}
      {forms.map((form, i) => (
        <section
          key={form.id ?? `novo-${i}`}
          className="space-y-4 rounded-lg border p-4"
          data-testid="studio-form"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              {t('formTitle')} (PT)
              <input
                className={STUDIO_INPUT}
                value={form.title.pt ?? ''}
                onChange={(e) => update(i, { title: { ...form.title, pt: e.target.value } })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t('formTitle')} (EN)
              <input
                className={STUDIO_INPUT}
                value={form.title.en ?? ''}
                onChange={(e) => update(i, { title: { ...form.title, en: e.target.value } })}
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t('kind')}
              <select
                className={STUDIO_INPUT}
                value={form.kind}
                onChange={(e) => update(i, { kind: e.target.value as FormDraft['kind'] })}
              >
                {(['rsvp', 'registration', 'custom'] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(`kinds.${k}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t('capacity')}
              <input
                type="number"
                min={1}
                className={STUDIO_INPUT}
                value={form.capacity ?? ''}
                onChange={(e) =>
                  update(i, { capacity: e.target.value ? Number(e.target.value) : null })
                }
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t('opensAt')}
              <input
                type="datetime-local"
                className={STUDIO_INPUT}
                value={isoToLocal(form.opens_at, tz)}
                onChange={(e) =>
                  update(i, { opens_at: e.target.value ? localToIso(e.target.value, tz) : null })
                }
              />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              {t('closesAt')}
              <input
                type="datetime-local"
                className={STUDIO_INPUT}
                value={isoToLocal(form.closes_at, tz)}
                onChange={(e) =>
                  update(i, { closes_at: e.target.value ? localToIso(e.target.value, tz) : null })
                }
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="accent-primary"
                checked={form.is_active}
                onChange={(e) => update(i, { is_active: e.target.checked })}
              />
              {t('active')}
            </label>
            <span className="font-mono text-xs text-muted-foreground">
              {t('key')}: {form.key}
            </span>
            {forms.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ml-auto text-destructive"
                onClick={() => setForms((fs) => fs.filter((_, j) => j !== i))}
              >
                {t('removeForm')}
              </Button>
            ) : null}
          </div>
          {form.replies ? <p className="text-xs text-muted-foreground">{t('hasReplies')}</p> : null}
          <h3 className="text-sm font-semibold">{t('fields')}</h3>
          <SchemaBuilder
            fields={form.schema.fields}
            onChange={(fields) => update(i, { schema: { version: 1, fields } })}
            disabled={!canCustomize}
            allowedTypes={[
              'text',
              'textarea',
              'email',
              'phone',
              'url',
              'number',
              'date',
              'time',
              'select',
              'multiselect',
              'checkbox',
            ]}
            idPrefix={`form-${i}`}
          />
        </section>
      ))}
      {event.features.multiple_forms ? (
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setForms((fs) => [
              ...fs,
              {
                key: `formulario-${fs.length + 1}`,
                kind: 'custom',
                title: { pt: 'Novo formulário' },
                schema: {
                  version: 1,
                  fields: [
                    {
                      key: 'name',
                      type: 'text',
                      label: { pt: 'Nome', en: 'Name' },
                      required: true,
                    },
                  ],
                },
                opens_at: null,
                closes_at: null,
                capacity: null,
                is_active: true,
              },
            ])
          }
        >
          {t('addForm')}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{t('multipleNotInPackage')}</p>
      )}
      <SaveIndicator status={status} />
    </div>
  )
}
