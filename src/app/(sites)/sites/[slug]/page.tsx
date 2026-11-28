import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'

/** Placeholder da página do convite — o motor de blocos/temas chega na Fase 2. */
export default function SitePage({ params }: PageProps<'/sites/[slug]'>) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <Suspense>
        <Placeholder slug={params.then((p) => p.slug)} />
      </Suspense>
    </main>
  )
}

async function Placeholder({ slug }: { slug: Promise<string> }) {
  const [value, t] = await Promise.all([slug, getTranslations('site')])
  return (
    <>
      <h1 className="font-serif text-3xl">{t('placeholderTitle', { slug: value })}</h1>
      <p className="text-neutral-600">{t('placeholderBody')}</p>
    </>
  )
}
