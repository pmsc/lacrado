import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { listDomains } from '@/features/domains/data'
import { photoUrl } from '@/features/gallery/public'
import { getEditorEvent, listCatalog } from '@/features/studio/data'
import { EventEditor } from '@/features/studio/editor/event-editor'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { pickLocalized } from '@/lib/i18n/localized'
import { publicInviteUrl } from '@/lib/invite-url'
import { createClient } from '@/lib/supabase/server'
import { vercelDomains } from '@/lib/vercel'

export const metadata: Metadata = { title: 'Editar convite' }

export default function EditEventPage({ params }: PageProps<'/studio/convites/[id]'>) {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Editor id={params.then((p) => p.id)} />
        </Suspense>
      </main>
    </>
  )
}

async function Editor({ id: idPromise }: { id: Promise<string> }) {
  await connection()
  const id = await idPromise
  const access = await requireOwner(`/studio/convites/${id}`)
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()

  const [event, catalog] = await Promise.all([getEditorEvent(id), listCatalog()])
  if (!event) notFound()
  const supabase = await createClient()
  const [{ data: members }, { data: clients }, domains, { data: photos }] = await Promise.all([
    supabase.from('event_members').select('user_id, role').eq('event_id', id),
    supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .order('created_at', { ascending: false }),
    listDomains(supabase, id),
    supabase
      .from('event_photos')
      .select('id, path, caption')
      .eq('event_id', id)
      .order('sort')
      .order('created_at'),
  ])
  const activeDomain = domains.find((d) => d.isPrimary && d.status === 'active')?.domain
  const profiles = new Map((clients ?? []).map((p) => [p.id, p]))
  const type = catalog.types.find((ty) => ty.id === event.eventTypeId)

  return (
    <EventEditor
      event={event}
      catalog={{
        typeName: type ? pickLocalized(type.name, 'pt') : '',
        typeFields: type?.fieldSchema.fields ?? [],
        themes: catalog.themes,
        packages: catalog.packages.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          maxLocales: p.features.max_locales,
        })),
      }}
      members={(members ?? []).map((m) => ({
        userId: m.user_id,
        role: m.role,
        email: profiles.get(m.user_id)?.email ?? '—',
        name: profiles.get(m.user_id)?.full_name ?? null,
      }))}
      clients={(clients ?? [])
        .filter((p) => p.role === 'client')
        .map((p) => ({ id: p.id, email: p.email, name: p.full_name }))}
      publicUrl={publicInviteUrl(event.slug, activeDomain)}
      domains={{ list: domains, vercelConfigured: vercelDomains() !== null }}
      photos={(photos ?? []).map((p) => ({ id: p.id, url: photoUrl(p.path), caption: p.caption }))}
    />
  )
}
