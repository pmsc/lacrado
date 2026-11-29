'use client'

import { useState } from 'react'

/**
 * Mapa do OpenStreetMap carregado só a pedido (melhor desempenho e privacidade:
 * nenhum pedido a terceiros até o convidado carregar no botão).
 */
export function MapEmbed({ src, title, label }: { src: string; title: string; label: string }) {
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        {label}
      </button>
    )
  }
  return (
    <iframe
      src={src}
      title={title}
      loading="lazy"
      className="card mt-4 aspect-[4/3] w-full border-0"
      referrerPolicy="no-referrer"
    />
  )
}
