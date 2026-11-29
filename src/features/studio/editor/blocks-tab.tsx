'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { isBlockAllowed } from '@/features/blocks/gating'
import { blockEditorFields } from '@/features/blocks/props'
import { BLOCK_TYPES, type BlockInstance, type BlockType } from '@/features/blocks/schema'

import { saveBlocks } from '../actions'
import type { EditorEvent } from '../data'
import { FieldEditor, STUDIO_INPUT } from '../field-editor'
import { SaveIndicator } from './event-editor'
import { useAutosave } from './use-autosave'

/** Secções do convite: ordem, visibilidade, conteúdo (props) e novas secções. */
export function BlocksTab({
  event,
  locales,
  onSaved,
}: {
  event: EditorEvent
  locales: string[]
  onSaved: () => void
}) {
  const t = useTranslations('studio.blocks')
  const [blocks, setBlocks] = useState<BlockInstance[]>(event.blocks)
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState<BlockType>('text')
  const status = useAutosave(blocks, (b) => saveBlocks(event.id, b), { onSaved, delay: 900 })
  const update = (id: string, patch: Partial<BlockInstance>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  const move = (index: number, dir: -1 | 1) =>
    setBlocks((bs) => {
      const next = [...bs]
      const [item] = next.splice(index, 1)
      next.splice(index + dir, 0, item!)
      return next
    })

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      <ol className="grid gap-2">
        {blocks.map((block, i) => {
          const allowed = isBlockAllowed(block.type, event.features)
          const fields = blockEditorFields[block.type].fields
          return (
            <li key={block.id} className="rounded-md border bg-card" data-testid="studio-block">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    className="accent-primary"
                    checked={block.visible}
                    onChange={(e) => update(block.id, { visible: e.target.checked })}
                    aria-label={`${t('visible')}: ${t(`names.${block.type}`)}`}
                  />
                  {t(`names.${block.type}`)}
                </label>
                {!allowed ? (
                  <span className="text-xs text-destructive">{t('notInPackage')}</span>
                ) : null}
                <span className="ml-auto flex flex-wrap gap-1">
                  {fields.length ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-expanded={open === block.id}
                      onClick={() => setOpen(open === block.id ? null : block.id)}
                    >
                      {open === block.id ? t('close') : t('edit')}
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    aria-label={t('moveUp')}
                  >
                    ↑
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={i === blocks.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label={t('moveDown')}
                  >
                    ↓
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setBlocks((bs) => bs.filter((b) => b.id !== block.id))}
                  >
                    {t('remove')}
                  </Button>
                </span>
              </div>
              {open === block.id ? (
                <div className="border-t p-3">
                  <FieldEditor
                    fields={fields}
                    value={block.props}
                    onChange={(props) => update(block.id, { props })}
                    locales={locales}
                    eventId={event.id}
                    idPrefix={block.id}
                  />
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm font-medium">
          {t('add')}
          <select
            className={STUDIO_INPUT}
            value={adding}
            onChange={(e) => setAdding(e.target.value as BlockType)}
          >
            {BLOCK_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`names.${type}`)}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="outline"
          onClick={() =>
            setBlocks((bs) => [
              ...bs.filter((b) => b.type !== 'footer'),
              {
                id: `${adding}-${crypto.randomUUID().slice(0, 8)}`,
                type: adding,
                visible: true,
                props: adding === 'form' ? { form_key: 'rsvp' } : {},
              },
              ...bs.filter((b) => b.type === 'footer'),
            ])
          }
        >
          {t('add')}
        </Button>
      </div>
      <SaveIndicator status={status} />
    </div>
  )
}
