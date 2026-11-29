import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { CreateEventForm } from '@/features/studio/create-event-form'
import { listCatalog } from '@/features/studio/data'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { clientEnv } from '@/lib/env/client'

export const metadata: Metadata = { title: 'Novo convite' }

export default function NewEventPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <NewEvent />
        </Suspense>
      </main>
    </>
  )
}

async function NewEvent() {
  await connection()
  const access = await requireOwner('/studio/convites/novo')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const catalog = await listCatalog()
  return (
    <>
      <h1 className="font-serif text-4xl font-semibold">{t('create.title')}</h1>
      <CreateEventForm
        types={catalog.types
          .filter((ty) => ty.is_active)
          .map((ty) => ({ id: ty.id, slug: ty.slug, name: ty.name, description: ty.description }))}
        packages={catalog.packages.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          maxLocales: p.features.max_locales,
        }))}
        inviteBase={`${clientEnv.NEXT_PUBLIC_SITE_URL}/c`}
      />
    </>
  )
}
