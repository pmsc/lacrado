'use client'

import { useNow } from './countdown.client'

/** Mostra "fechado" depois do prazo (a validação a sério é feita no servidor, Fase 3). */
export function FormStatus({
  closesAt,
  open,
  closed,
}: {
  closesAt: string | null
  open: string
  closed: string
}) {
  const now = useNow()
  const isClosed = closesAt !== null && now !== null && now > new Date(closesAt).getTime()
  return <p className="mt-6 text-muted">{isClosed ? closed : open}</p>
}
