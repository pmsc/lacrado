'use client'

import { useState } from 'react'

import type { FieldDefinition } from '@/features/forms/schema'

import { saveDetails } from '../actions'
import type { EditorEvent } from '../data'
import { FieldEditor } from '../field-editor'
import { SaveIndicator } from './event-editor'
import { useAutosave } from './use-autosave'

/** Dados do evento pedidos pelo tipo (a data/hora fica em "Básicos"). */
export function DetailsTab({
  event,
  fields,
  locales,
  onSaved,
}: {
  event: EditorEvent
  fields: FieldDefinition[]
  locales: string[]
  onSaved: () => void
}) {
  const [details, setDetails] = useState(event.details)
  const status = useAutosave(details, (d) => saveDetails(event.id, d), { onSaved, delay: 900 })
  const editable = fields.filter((f) => !(f.key === 'date' && f.type === 'datetime'))
  return (
    <div className="space-y-4">
      <FieldEditor
        fields={editable}
        value={details}
        onChange={setDetails}
        locales={locales}
        eventId={event.id}
        idPrefix="detalhe"
      />
      <SaveIndicator status={status} />
    </div>
  )
}
