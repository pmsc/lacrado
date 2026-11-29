'use client'

import { useEffect, useRef, useState } from 'react'

import type { ActionResult } from '../actions'

export type SaveStatus = { state: 'idle' | 'saving' | 'saved' | 'error'; error?: string }

/**
 * Grava automaticamente (com debounce) sempre que o valor muda. Não grava o valor
 * inicial. `onSaved` corre depois de cada gravação bem-sucedida (ex.: recarregar a
 * pré-visualização).
 */
export function useAutosave<T>(
  value: T,
  save: (value: T) => Promise<ActionResult>,
  options: { delay?: number; onSaved?: () => void; enabled?: boolean } = {},
): SaveStatus {
  const { delay = 700, enabled = true } = options
  const [status, setStatus] = useState<SaveStatus>({ state: 'idle' })
  const serialized = JSON.stringify(value)
  const last = useRef(serialized)
  const saveRef = useRef(save)
  const onSavedRef = useRef(options.onSaved)
  useEffect(() => {
    saveRef.current = save
    onSavedRef.current = options.onSaved
  })

  useEffect(() => {
    if (!enabled || serialized === last.current) return
    const timer = setTimeout(async () => {
      setStatus({ state: 'saving' })
      try {
        const result = await saveRef.current(JSON.parse(serialized) as T)
        if (result.ok) {
          last.current = serialized
          setStatus({ state: 'saved' })
          onSavedRef.current?.()
        } else {
          setStatus({ state: 'error', error: result.error })
        }
      } catch (error) {
        setStatus({ state: 'error', error: error instanceof Error ? error.message : 'unknown' })
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [serialized, delay, enabled])

  return status
}
