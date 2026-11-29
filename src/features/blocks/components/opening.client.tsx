'use client'

import { useEffect, useState, type ReactNode } from 'react'

const OPEN_MS = 900

/**
 * Abertura do convite (quebrar o selo / abrir o envelope). Mostrada uma vez por
 * sessão; respeita `prefers-reduced-motion` (abre sem animação). Sem JavaScript o
 * convite aparece logo (ver o <noscript> no bloco).
 */
export function Opening({
  storageKey,
  variant,
  label,
  hint,
  children,
}: {
  storageKey: string
  variant: 'seal' | 'envelope'
  label: string
  hint: string
  children: ReactNode
}) {
  const [state, setState] = useState<'closed' | 'opening' | 'open'>('closed')

  useEffect(() => {
    try {
      if (sessionStorage.getItem(storageKey)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- estado vindo do browser
        setState('open')
        return
      }
    } catch {
      // sessionStorage indisponível (modo privado antigo): mostra a abertura.
    }
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [storageKey])

  function open() {
    try {
      sessionStorage.setItem(storageKey, '1')
    } catch {}
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.documentElement.style.overflow = ''
    if (reduced) {
      setState('open')
      return
    }
    setState('opening')
    setTimeout(() => setState('open'), OPEN_MS)
  }

  if (state === 'open') return null

  return (
    <div
      className={`opening opening--${variant}`}
      data-state={state}
      onKeyDown={(e) => e.key === 'Escape' && open()}
    >
      <div className="opening-stage">
        <button type="button" className="opening-trigger" onClick={open}>
          {children}
          <span className="opening-label">{label}</span>
        </button>
        <p className="opening-hint">{hint}</p>
      </div>
    </div>
  )
}
