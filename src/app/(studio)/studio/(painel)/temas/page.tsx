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

export const metadata: Metadata = { title: 'Temas' }

export default function ThemesPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Themes />
        </Suspense>
      </main>
    </>
  )
}

async function Themes() {
  await connection()
  const access = await requireOwner('/studio/temas')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const { themes, types } = await listCatalog()
  const groups = [
    { id: null as string | null, name: t('theme.universal') },
    ...types.map((ty) => ({ id: ty.id as string | null, name: pickLocalized(ty.name, 'pt') })),
  ]
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-4xl font-semibold">{t('themes.title')}</h1>
        <Button asChild>
          <Link href="/studio/temas/novo">{t('themes.new')}</Link>
        </Button>
      </div>
      {groups.map((group) => {
        const list = themes.filter((th) => th.eventTypeId === group.id)
        if (!list.length) return null
        return (
          <section key={group.id ?? 'universal'} className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold">{group.name}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((th) => {
                const c = th.tokens.colors
                return (
                  <li
                    key={th.id}
                    className="overflow-hidden rounded-lg border"
                    data-testid="studio-theme"
                  >
                    <div className="p-4" style={{ background: c.background, color: c.text }}>
                      <p className="text-2xl" style={{ fontFamily: th.tokens.fonts.heading }}>
                        {pickLocalized(th.name, 'pt')}
                      </p>
                      <p className="mt-1 text-xs" style={{ color: c.muted }}>
                        {th.tokens.fonts.heading} · {th.tokens.fonts.body}
                      </p>
                      <span
                        className="mt-3 inline-block rounded-full px-3 py-1 text-xs"
                        style={{ background: c.primary, color: c.surface }}
                      >
                        Aa
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 bg-card px-4 py-2 text-sm">
                      <Link href={`/studio/temas/${th.id}`} className="hover:underline">
                        {t('themes.edit')}
                      </Link>
                      <Link href={`/studio/temas/novo?de=${th.id}`} className="hover:underline">
                        {t('themes.duplicate')}
                      </Link>
                      {th.isCustom ? (
                        <span className="text-xs text-muted-foreground">{t('themes.custom')}</span>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
