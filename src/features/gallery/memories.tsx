import Image from 'next/image'

import type { BlockContext } from '@/features/blocks/context'
import { Section } from '@/features/blocks/ui'

import { getEventPhotos } from './public'

/** "Memórias": fotos do evento carregadas pelos anfitriões, no fim do convite. */
export async function MemoriesSection({ ctx }: { ctx: BlockContext }) {
  const photos = await getEventPhotos(ctx.event.slug)
  if (!photos.length) return null
  return (
    <Section id="memorias" title={ctx.t('memories.title')} className="max-w-5xl">
      <p className="mb-6 text-center text-muted">{ctx.t('memories.intro')}</p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="memories">
        {photos.map((p, i) => (
          <li key={p.id} className={i === 0 ? 'col-span-2 row-span-2' : ''}>
            <figure className="grid gap-1">
              <Image
                src={p.url}
                alt={p.caption ?? ctx.t('memories.alt', { n: i + 1 })}
                width={i === 0 ? 900 : 450}
                height={i === 0 ? 900 : 450}
                sizes={i === 0 ? '(min-width: 640px) 66vw, 100vw' : '(min-width: 640px) 33vw, 50vw'}
                className="card aspect-square h-auto w-full object-cover"
              />
              {p.caption ? (
                <figcaption className="text-sm text-muted">{p.caption}</figcaption>
              ) : null}
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  )
}
