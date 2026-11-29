'use client'

import { useState } from 'react'

export function CopyButton({ value, label, done }: { value: string; label: string; done: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-secondary btn-small"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value.replace(/\s+/g, ''))
          setCopied(true)
          setTimeout(() => setCopied(false), 2000)
        } catch {
          // Sem permissão para a área de transferência: o valor continua visível.
        }
      }}
    >
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  )
}
