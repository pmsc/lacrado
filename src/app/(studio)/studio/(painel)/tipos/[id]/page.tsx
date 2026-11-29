import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { blockTemplatesSchema } from '@/features/blocks/schema'
import { listCatalog } from '@/features/studio/data'
import { StudioNav } from '@/features/studio/nav'
import { TypeEditor, type TypeDraft } from '@/features/studio/type-editor'
import { requireOwner } from '@/lib/auth/guards'

export const metadata: Metadata = { title: 'Tipo de evento' }

export default function TypePage({ params }: PageProps<'/studio/tipos/[id]'>) {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Type id={params.then((p) => p.id)} />
        </Suspense>
      </main>
    </>
  )
}

const EMPTY: TypeDraft = {
  slug: '',
  name: { pt: '' },
  description: {},
  fields: [
    { key: 'title', type: 'text', label: { pt: 'Título', en: 'Title' }, required: true },
    {
      key: 'date',
      type: 'datetime',
      label: { pt: 'Data e hora', en: 'Date and time' },
      required: true,
    },
  ],
  blocks: [
    { type: 'hero', visible: true, props: {} },
    { type: 'text', visible: true, props: {} },
    { type: 'venue', visible: true, props: {} },
    { type: 'form', visible: true, props: { form_key: 'rsvp' } },
    { type: 'footer', visible: true, props: {} },
  ],
  rsvp: [{ key: 'name', type: 'text', label: { pt: 'Nome', en: 'Name' }, required: true }],
  formKind: 'rsvp',
  isActive: true,
}

async function Type({ id: idPromise }: { id: Promise<string> }) {
  await connection()
  const id = await idPromise
  const access = await requireOwner(`/studio/tipos/${id}`)
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  let initial = EMPTY
  if (id !== 'novo') {
    const { types } = await listCatalog()
    const type = types.find((ty) => ty.id === id)
    if (!type) notFound()
    initial = {
      id: type.id,
      slug: type.slug,
      name: { pt: type.name.pt ?? '', en: type.name.en },
      description: type.description,
      fields: type.fieldSchema.fields,
      blocks: blockTemplatesSchema.safeParse(type.default_blocks).data ?? [],
      rsvp: type.rsvpSchema.fields,
      formKind: type.default_form_kind,
      isActive: type.is_active,
    }
  }
  return (
    <>
      <Link href="/studio/tipos" className="text-sm text-muted-foreground hover:underline">
        ← {t('types.title')}
      </Link>
      <h1 className="font-serif text-4xl font-semibold">
        {initial.id ? initial.name.pt : t('types.new')}
      </h1>
      <TypeEditor initial={initial} />
    </>
  )
}
