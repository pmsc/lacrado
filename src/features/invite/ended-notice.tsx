'use client'

import { useNow } from '@/features/blocks/components/countdown.client'

/** Aviso "o evento já aconteceu" (depois do fim, ou 12 h depois do início). */
export function EndedNotice({ endsAt, text }: { endsAt: string; text: string }) {
  const now = useNow()
  if (now === null || now < new Date(endsAt).getTime()) return null
  return (
    <p role="status" className="ended-notice">
      {text}
    </p>
  )
}
