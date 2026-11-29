'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { BLOCK_TYPES, type BlockTemplate, type BlockType } from '@/features/blocks/schema'
import type { FieldDefinition } from '@/features/forms/schema'

import { saveEventType } from './actions'
import { STUDIO_INPUT } from './field-editor'
import { SchemaBuilder } from './schema-builder'

export type TypeDraft = {
  id?: string
  slug: string
  name: { pt: string; en?: string }
  description: { pt?: string; en?: string }
  fields: FieldDefinition[]
  blocks: BlockTemplate[]
  rsvp: FieldDefinition[]
  formKind: 'rsvp' | 'registration' | 'custom'
  isActive: boolean
}

/** Editor de tipo de evento: campos dos detalhes, secções e perguntas por defeito. */
export function TypeEditor({ initial }: { initial: TypeDraft }) {
  const t = useTranslations('studio')
  const router = useRouter()
  const [draft, setDraft] = useState(initial)
  const [adding, setAdding] = useState<BlockType>('text')
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [pending, start] = useTransition()
  const set = <K extends keyof TypeDraft>(key: K, value: TypeDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }))
  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = [...draft.blocks]
    const [item] = next.splice(i, 1)
    next.splice(i + dir, 0, item!)
    set('blocks', next)
  }

  return (
    <form
      className="grid gap-8"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const result = await saveEventType({
            id: draft.id,
            slug: draft.slug,
            name: draft.name,
            description: draft.description,
            field_schema: { version: 1, fields: draft.fields },
            default_blocks: draft.blocks,
            default_rsvp_schema: { version: 1, fields: draft.rsvp },
            default_form_kind: draft.formKind,
            is_active: draft.isActive,
          })
          if (result.ok) {
            setMessage({ ok: true, text: t('types.saved') })
            if (!draft.id && result.id) router.replace(`/studio/tipos/${result.id}`)
          } else setMessage({ ok: false, text: t('types.error', { details: result.error }) })
        })
      }}
    >
      <div className="grid gap-4 sm:max-w-2xl sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">
          {t('types.namePt')}
          <input
            className={STUDIO_INPUT}
            required
            value={draft.name.pt}
            onChange={(e) => set('name', { ...draft.name, pt: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('types.nameEn')}
          <input
            className={STUDIO_INPUT}
            value={draft.name.en ?? ''}
            onChange={(e) => set('name', { ...draft.name, en: e.target.value })}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('types.slug')}
          <input
            className={`${STUDIO_INPUT} font-mono`}
            required
            value={draft.slug}
            disabled={Boolean(draft.id)}
            onChange={(e) => set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('types.formKind')}
          <select
            className={STUDIO_INPUT}
            value={draft.formKind}
            onChange={(e) => set('formKind', e.target.value as TypeDraft['formKind'])}
          >
            {(['rsvp', 'registration', 'custom'] as const).map((k) => (
              <option key={k} value={k}>
                {t(`forms.kinds.${k}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium sm:col-span-2">
          {t('types.descriptionPt')}
          <input
            className={STUDIO_INPUT}
            value={draft.description.pt ?? ''}
            onChange={(e) => set('description', { ...draft.description, pt: e.target.value })}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-primary"
            checked={draft.isActive}
            onChange={(e) => set('isActive', e.target.checked)}
          />
          {t('types.active')}
        </label>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold">{t('types.detailsFields')}</h2>
        <SchemaBuilder
          fields={draft.fields}
          onChange={(fields) => set('fields', fields)}
          idPrefix="tipo-campos"
        />
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold">{t('types.defaultBlocks')}</h2>
        <ol className="grid gap-2 sm:max-w-xl">
          {draft.blocks.map((b, i) => (
            <li
              key={`${b.type}-${i}`}
              className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-sm"
            >
              {t(`blocks.names.${b.type}`)}
              <span className="ml-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={i === 0}
                  onClick={() => moveBlock(i, -1)}
                  aria-label={t('blocks.moveUp')}
                >
                  ↑
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={i === draft.blocks.length - 1}
                  onClick={() => moveBlock(i, 1)}
                  aria-label={t('blocks.moveDown')}
                >
                  ↓
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() =>
                    set(
                      'blocks',
                      draft.blocks.filter((_, j) => j !== i),
                    )
                  }
                >
                  {t('blocks.remove')}
                </Button>
              </span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-end gap-2">
          <select
            className={`${STUDIO_INPUT} w-auto`}
            value={adding}
            onChange={(e) => setAdding(e.target.value as BlockType)}
            aria-label={t('blocks.add')}
          >
            {BLOCK_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`blocks.names.${type}`)}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              set('blocks', [
                ...draft.blocks,
                {
                  type: adding,
                  visible: true,
                  props: adding === 'form' ? { form_key: 'rsvp' } : {},
                },
              ])
            }
          >
            {t('blocks.add')}
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-semibold">{t('types.defaultForm')}</h2>
        <SchemaBuilder
          fields={draft.rsvp}
          onChange={(fields) => set('rsvp', fields)}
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
          idPrefix="tipo-rsvp"
        />
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {t('types.save')}
        </Button>
        {message ? (
          <p
            role="status"
            className={`text-sm ${message.ok ? 'text-muted-foreground' : 'font-medium text-destructive'}`}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </form>
  )
}
