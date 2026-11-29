import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { Button } from '@/components/ui/button'
import { listCatalog } from '@/features/studio/data'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { pickLocalized } from '@/lib/i18n/localized'

export const metadata: Metadata = { title: 'Tipos de evento' }

export default function TypesPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Types />
        </Suspense>
      </main>
    </>
  )
}

async function Types() {
  await connection()
  const access = await requireOwner('/studio/tipos')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const { types, themes } = await listCatalog()
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl font-semibold">{t('types.title')}</h1>
        <Button asChild>
          <Link href="/studio/tipos/novo">{t('types.new')}</Link>
        </Button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((type) => (
          <li key={type.id} className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold">
                {pickLocalized(type.name, 'pt')}
              </h2>
              <Link href={`/studio/tipos/${type.id}`} className="text-sm hover:underline">
                {t('types.edit')}
              </Link>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {pickLocalized(type.description, 'pt')}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {type.fieldSchema.fields.length} campos ·{' '}
              {themes.filter((th) => th.eventTypeId === type.id).length} temas
              {type.is_active ? '' : ' · inativo'}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}
