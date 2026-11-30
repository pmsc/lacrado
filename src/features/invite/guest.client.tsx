'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/** Convidado do link pessoal (`?g=<token>`), conhecido depois de a página abrir. */
export type GuestInfo = { token: string; name: string; maxParty: number; responded: boolean }

const GuestContext = createContext<GuestInfo | null>(null)

export const useGuest = () => useContext(GuestContext)

/** Conta a visita e, com link pessoal, identifica o convidado (ver /api/track). */
export function GuestProvider({
  slug,
  track,
  children,
}: {
  slug: string
  track: boolean
  children: ReactNode
}) {
  const [guest, setGuest] = useState<GuestInfo | null>(null)
  useEffect(() => {
    if (!track) return
    const token = new URLSearchParams(window.location.search).get('g') ?? undefined
    const controller = new AbortController()
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, g: token }),
      signal: controller.signal,
      keepalive: true,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { guest?: Omit<GuestInfo, 'token'> | null } | null) => {
        if (body?.guest && token) setGuest({ ...body.guest, token })
      })
      .catch(() => {})
    return () => controller.abort()
  }, [slug, track])
  return <GuestContext.Provider value={guest}>{children}</GuestContext.Provider>
}

/** "Olá, Ana!" no topo do convite, quando aberto pelo link pessoal. */
export function GuestGreeting({ template }: { template: string }) {
  const guest = useGuest()
  if (!guest) return null
  return (
    <p className="guest-greeting font-heading" role="status" data-testid="guest-greeting">
      {template.replace('{name}', guest.name)}
    </p>
  )
}
