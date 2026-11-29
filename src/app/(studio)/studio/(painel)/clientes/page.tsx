import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { ClientsPanel } from '@/features/studio/clients-panel'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Clientes' }

export default function ClientsPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Clients />
        </Suspense>
      </main>
    </>
  )
}

async function Clients() {
  await connection()
  const access = await requireOwner('/studio/clientes')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const supabase = await createClient()
  const [{ data: profiles }, { data: members }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name')
      .eq('role', 'client')
      .order('created_at', { ascending: false }),
    supabase.from('event_members').select('user_id, role, event:events(id, title)'),
  ])
  const clients = (profiles ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    name: p.full_name,
    events: (members ?? [])
      .filter((m) => m.user_id === p.id && m.event)
      .map((m) => ({ id: m.event!.id, title: m.event!.title, role: m.role })),
  }))
  return (
    <>
      <h1 className="font-serif text-4xl font-semibold">{t('clients.title')}</h1>
      <ClientsPanel clients={clients} />
    </>
  )
}
