import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'

import { previewEvent } from '@/features/studio/data'
import { themeTokensSchema } from '@/features/themes/schema'
import { InviteView } from '@/features/invite/view'
import { requireOwner } from '@/lib/auth/guards'

type Props = PageProps<'/studio/pre-visualizar/[id]/[lang]'>

/**
 * Pré-visualização do Studio: o convite tal como está gravado (também em rascunho),
 * com o mesmo motor da página pública. `?tema=<base64url JSON>` pré-visualiza tokens
 * de um tema ainda não gravado (editor de temas).
 */
export default function PreviewPage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-svh" />}>
      <Preview {...props} />
    </Suspense>
  )
}

function decodeTokens(value: string | string[] | undefined) {
  if (typeof value !== 'string' || !value) return undefined
  try {
    return themeTokensSchema.safeParse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')))
      .data
  } catch {
    return undefined
  }
}

async function Preview({ params, searchParams }: Props) {
  // Sempre por pedido (sessão do owner e rascunhos): nada é pré-renderizado.
  await connection()
  const [{ id, lang }, query] = await Promise.all([params, searchParams])
  const access = await requireOwner(`/studio/pre-visualizar/${id}/${lang}`)
  if (!access.ok || !/^[0-9a-f-]{36}$/.test(id)) notFound()
  const event = await previewEvent(id, decodeTokens(query.tema))
  if (!event) notFound()
  const t = await getTranslations('studio.editor')
  return (
    <>
      <p className="sticky top-0 z-40 bg-black/75 px-3 py-1 text-center text-xs font-medium tracking-wide text-white uppercase">
        {t('previewBanner')}
      </p>
      <InviteView event={event} lang={lang} track={false} />
    </>
  )
}
