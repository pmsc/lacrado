import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { LeadsList } from '@/features/studio/leads-list'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { pickLocalized } from '@/lib/i18n/localized'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Pedidos' }

export default function LeadsPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Leads />
        </Suspense>
      </main>
    </>
  )
}

async function Leads() {
  await connection()
  const access = await requireOwner('/studio/pedidos')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const supabase = await createClient()
  const [{ data: leads }, { data: types }, { data: packages }] = await Promise.all([
    supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('event_types').select('slug, name'),
    supabase.from('packages').select('slug, name'),
  ])
  const typeName = new Map(
    (types ?? []).map((ty) => [ty.slug, pickLocalized(ty.name as never, 'pt')]),
  )
  const packageName = new Map(
    (packages ?? []).map((p) => [p.slug, pickLocalized(p.name as never, 'pt')]),
  )
  return (
    <>
      <h1 className="font-serif text-4xl font-semibold">{t('leads.title')}</h1>
      <LeadsList
        leads={(leads ?? []).map((l) => ({
          id: l.id,
          createdAt: l.created_at,
          name: l.name,
          email: l.email,
          phone: l.phone,
          eventType: l.event_type_slug
            ? (typeName.get(l.event_type_slug) ?? l.event_type_slug)
            : null,
          eventDate: l.event_date,
          packageName: l.package_slug ? (packageName.get(l.package_slug) ?? l.package_slug) : null,
          message: l.message,
          status: l.status,
        }))}
      />
    </>
  )
}
