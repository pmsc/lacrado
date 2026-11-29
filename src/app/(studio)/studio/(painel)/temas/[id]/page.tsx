import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { FALLBACK_TOKENS } from '@/features/invite/context'
import { listCatalog, listStudioEvents } from '@/features/studio/data'
import { StudioNav } from '@/features/studio/nav'
import { ThemeEditor, type ThemeDraft } from '@/features/studio/theme-editor'
import { requireOwner } from '@/lib/auth/guards'
import { pickLocalized } from '@/lib/i18n/localized'

export const metadata: Metadata = { title: 'Tema' }

type Props = PageProps<'/studio/temas/[id]'>

export default function ThemePage(props: Props) {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-[1600px] flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Theme {...props} />
        </Suspense>
      </main>
    </>
  )
}

async function Theme({ params, searchParams }: Props) {
  await connection()
  const [{ id }, query] = await Promise.all([params, searchParams])
  const access = await requireOwner(`/studio/temas/${id}`)
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const [{ themes, types }, events] = await Promise.all([listCatalog(), listStudioEvents()])
  const typeOf = new Map(types.map((ty) => [ty.slug, ty.id]))

  let initial: ThemeDraft
  if (id === 'novo') {
    const source = themes.find((th) => th.id === query.de)
    initial = {
      slug: source ? `${source.slug}-copia` : '',
      name: { pt: source ? `${pickLocalized(source.name, 'pt')} (cópia)` : '' },
      eventTypeId: source?.eventTypeId ?? null,
      tokens: source?.tokens ?? FALLBACK_TOKENS,
      isActive: true,
    }
  } else {
    const theme = themes.find((th) => th.id === id)
    if (!theme) notFound()
    initial = {
      id: theme.id,
      slug: theme.slug,
      name: { pt: theme.name.pt ?? '', en: theme.name.en },
      eventTypeId: theme.eventTypeId,
      tokens: theme.tokens,
      isActive: true,
    }
  }

  return (
    <>
      <Link href="/studio/temas" className="text-sm text-muted-foreground hover:underline">
        ← {t('themes.title')}
      </Link>
      <h1 className="font-serif text-4xl font-semibold">
        {initial.id ? initial.name.pt : t('themes.new')}
      </h1>
      <ThemeEditor
        initial={initial}
        types={types.map((ty) => ({ id: ty.id, name: pickLocalized(ty.name, 'pt') }))}
        events={events.map((e) => ({
          id: e.id,
          title: e.title,
          typeId: (e.type && typeOf.get(e.type.slug)) ?? '',
        }))}
      />
    </>
  )
}
