import Image from 'next/image'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { Section } from '../ui'

export function GalleryBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'gallery'>>) {
  const images = props.images ?? []
  if (images.length === 0) return null
  return (
    <Section id={id} title={ctx.text(props.title) || ctx.t('gallery.title')} className="max-w-4xl">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <li key={i} className={i === 0 ? 'col-span-2 sm:col-span-1' : ''}>
            <Image
              src={img.src}
              alt={ctx.text(img.alt)}
              width={600}
              height={600}
              sizes="(min-width: 640px) 33vw, 50vw"
              className="card aspect-square h-auto w-full object-cover"
              unoptimized={img.src.endsWith('.svg')}
            />
          </li>
        ))}
      </ul>
    </Section>
  )
}
