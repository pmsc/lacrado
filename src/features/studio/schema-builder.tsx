'use client'

import { useTranslations } from 'next-intl'

import { Button } from '@/components/ui/button'
import { FIELD_TYPES, type FieldDefinition } from '@/features/forms/schema'

import { STUDIO_INPUT } from './field-editor'

/**
 * Construtor de campos (FieldSchema): perguntas dos formulários de RSVP e campos dos
 * detalhes de um tipo de evento. Cada campo: chave, pergunta PT/EN, tipo, obrigatório,
 * ajuda, opções, mostrar-só-se e subcampos (listas).
 */

function keyFrom(label: string, taken: Set<string>) {
  const base =
    label
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/^(\d)/, 'c_$1')
      .slice(0, 40) || 'campo'
  let key = base
  for (let i = 2; taken.has(key); i++) key = `${base}_${i}`
  return key
}

function optionsToText(field: FieldDefinition) {
  return (field.options ?? [])
    .map((o) => `${o.value} | ${o.label.pt ?? ''}${o.label.en ? ` | ${o.label.en}` : ''}`)
    .join('\n')
}

function textToOptions(text: string): FieldDefinition['options'] {
  return text
    .split('\n')
    .map((line) => line.split('|').map((p) => p.trim()))
    .filter(([value]) => value)
    .map(([value, pt, en]) => ({
      value: value!.toLowerCase().replace(/[^a-z0-9_-]+/g, '_'),
      label: { pt: pt || value!, ...(en ? { en } : {}) },
    }))
}

export function SchemaBuilder({
  fields,
  onChange,
  disabled,
  allowedTypes = FIELD_TYPES,
  idPrefix = 'campo',
}: {
  fields: FieldDefinition[]
  onChange: (fields: FieldDefinition[]) => void
  disabled?: boolean
  allowedTypes?: readonly FieldDefinition['type'][]
  idPrefix?: string
}) {
  const t = useTranslations('studio.forms')
  const update = (i: number, patch: Partial<FieldDefinition>) =>
    onChange(fields.map((f, j) => (j === i ? ({ ...f, ...patch } as FieldDefinition) : f)))
  const move = (i: number, dir: -1 | 1) => {
    const next = [...fields]
    const [item] = next.splice(i, 1)
    next.splice(i + dir, 0, item!)
    onChange(next)
  }

  return (
    <fieldset disabled={disabled} className="grid gap-3 disabled:opacity-60">
      {fields.map((field, i) => {
        const others = fields.filter(
          (f) => f.key !== field.key && (f.type === 'select' || f.type === 'checkbox'),
        )
        const showIfField = fields.find((f) => f.key === field.showIf?.key)
        return (
          <div
            key={`${idPrefix}-${i}`}
            className="grid gap-3 rounded-md border bg-card p-3"
            data-testid="schema-field"
          >
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <label className="grid gap-1 text-xs font-medium">
                {t('fieldLabel')} (PT)
                <input
                  className={STUDIO_INPUT}
                  value={field.label.pt ?? ''}
                  onChange={(e) => update(i, { label: { ...field.label, pt: e.target.value } })}
                />
              </label>
              <label className="grid gap-1 text-xs font-medium">
                {t('fieldType')}
                <select
                  className={STUDIO_INPUT}
                  value={field.type}
                  onChange={(e) => {
                    const type = e.target.value as FieldDefinition['type']
                    update(i, {
                      type,
                      options:
                        type === 'select' || type === 'multiselect'
                          ? field.options?.length
                            ? field.options
                            : [{ value: 'sim', label: { pt: 'Sim' } }]
                          : undefined,
                      fields:
                        type === 'repeater'
                          ? field.fields?.length
                            ? field.fields
                            : [{ key: 'nome', type: 'text', label: { pt: 'Nome' } }]
                          : undefined,
                    })
                  }}
                >
                  {allowedTypes.map((type) => (
                    <option key={type} value={type}>
                      {t(`types.${type}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-xs font-medium">
                {t('fieldKey')}
                <input
                  className={`${STUDIO_INPUT} font-mono`}
                  value={field.key}
                  pattern="[a-z][a-z0-9_]*"
                  onChange={(e) =>
                    update(i, { key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '') })
                  }
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-medium">
                {t('fieldLabel')} (EN)
                <input
                  className={STUDIO_INPUT}
                  value={field.label.en ?? ''}
                  onChange={(e) =>
                    update(i, {
                      label: { ...field.label, en: e.target.value || undefined } as never,
                    })
                  }
                />
              </label>
              <label className="grid gap-1 text-xs font-medium">
                {t('fieldHelp')}
                <input
                  className={STUDIO_INPUT}
                  value={field.help?.pt ?? ''}
                  onChange={(e) =>
                    update(i, {
                      help: e.target.value ? { ...field.help, pt: e.target.value } : undefined,
                    })
                  }
                />
              </label>
            </div>
            {field.type === 'select' || field.type === 'multiselect' ? (
              <label className="grid gap-1 text-xs font-medium">
                {t('options')}
                <textarea
                  className={`${STUDIO_INPUT} font-mono`}
                  rows={Math.max(2, field.options?.length ?? 2)}
                  defaultValue={optionsToText(field)}
                  onBlur={(e) => update(i, { options: textToOptions(e.target.value) })}
                />
              </label>
            ) : null}
            {field.type === 'number' ? (
              <div className="grid grid-cols-2 gap-3 sm:max-w-xs">
                <label className="grid gap-1 text-xs font-medium">
                  {t('min')}
                  <input
                    type="number"
                    className={STUDIO_INPUT}
                    value={field.min ?? ''}
                    onChange={(e) =>
                      update(i, { min: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium">
                  {t('max')}
                  <input
                    type="number"
                    className={STUDIO_INPUT}
                    value={field.max ?? ''}
                    onChange={(e) =>
                      update(i, { max: e.target.value === '' ? undefined : Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            ) : null}
            {field.type === 'repeater' ? (
              <div className="grid gap-2 border-l-2 pl-3">
                <span className="text-xs font-medium">{t('subfields')}</span>
                <SchemaBuilder
                  fields={field.fields ?? []}
                  onChange={(sub) => update(i, { fields: sub })}
                  allowedTypes={allowedTypes.filter((ty) => ty !== 'repeater')}
                  idPrefix={`${idPrefix}-${i}`}
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  className="accent-primary"
                  checked={field.required === true}
                  onChange={(e) => update(i, { required: e.target.checked || undefined })}
                />
                {t('fieldRequired')}
              </label>
              {others.length ? (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">{t('showIf')}</span>
                  <select
                    aria-label={t('showIfField')}
                    className={`${STUDIO_INPUT} w-auto py-1`}
                    value={field.showIf?.key ?? ''}
                    onChange={(e) => {
                      const target = fields.find((f) => f.key === e.target.value)
                      update(i, {
                        showIf: target
                          ? {
                              key: target.key,
                              equals:
                                target.type === 'checkbox'
                                  ? true
                                  : (target.options?.[0]?.value ?? ''),
                            }
                          : undefined,
                      })
                    }}
                  >
                    <option value="">—</option>
                    {others.map((f) => (
                      <option key={f.key} value={f.key}>
                        {f.label.pt ?? f.key}
                      </option>
                    ))}
                  </select>
                  {showIfField?.type === 'select' ? (
                    <select
                      aria-label={t('showIfValue')}
                      className={`${STUDIO_INPUT} w-auto py-1`}
                      value={String(field.showIf?.equals ?? '')}
                      onChange={(e) =>
                        update(i, { showIf: { key: showIfField.key, equals: e.target.value } })
                      }
                    >
                      {showIfField.options?.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label.pt ?? o.value}
                        </option>
                      ))}
                    </select>
                  ) : null}
                </span>
              ) : null}
              <span className="ml-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  aria-label="↑"
                >
                  ↑
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={i === fields.length - 1}
                  onClick={() => move(i, 1)}
                  aria-label="↓"
                >
                  ↓
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => onChange(fields.filter((_, j) => j !== i))}
                >
                  {t('remove')}
                </Button>
              </span>
            </div>
          </div>
        )
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        onClick={() => {
          const taken = new Set(fields.map((f) => f.key))
          onChange([
            ...fields,
            { key: keyFrom('pergunta', taken), type: 'text', label: { pt: 'Nova pergunta' } },
          ])
        }}
      >
        {t('addField')}
      </Button>
    </fieldset>
  )
}
