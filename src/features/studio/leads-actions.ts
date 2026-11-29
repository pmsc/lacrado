'use server'

import { refresh } from 'next/cache'
import { z } from 'zod'

import { requireOwner } from '@/lib/auth/guards'
import { createClient } from '@/lib/supabase/server'

const LEAD_STATUSES = ['new', 'contacted', 'won', 'lost', 'spam'] as const

/** Muda o estado de um pedido de proposta (só owner; o RLS volta a verificar). */
export async function setLeadStatus(id: string, status: string) {
  const access = await requireOwner('/studio/pedidos')
  if (!access.ok) return { ok: false as const }
  const parsed = z.object({ id: z.uuid(), status: z.enum(LEAD_STATUSES) }).safeParse({ id, status })
  if (!parsed.success) return { ok: false as const }
  const supabase = await createClient()
  const { error } = await supabase
    .from('leads')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.id)
  if (error) return { ok: false as const }
  refresh()
  return { ok: true as const }
}
