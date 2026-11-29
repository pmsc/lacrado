import Image from 'next/image'

import { formatEventDate, formatEventTime } from '@/features/invite/format'

import type { BlockComponentProps } from '../context'
import { eventHeadline, mainLocation } from '../headline'
import type { BlockProps } from '../props'
import { Ornament } from '../ui'

export function HeroBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'hero'>>) {
  const { event, locale, t, text, tokens } = ctx
  const age = event.details.age
  const subtitle =
    text(props.subtitle) ||
    (typeof age === 'number' && event.event_type === 'aniversario'
      ? t('hero.birthday', { age })
      : '')
  const place = mainLocation(ctx)
  const image =
    props.image ??
    (typeof event.details.cover_image === 'string' ? event.details.cover_image : undefined)

  return (
    <header
      id={id}
      className="relative flex min-h-[88svh] flex-col items-center justify-center px-6 py-20 text-center"
    >
      {image ? (
        <Image
          src={image}
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover opacity-25"
          unoptimized={image.endsWith('.svg')}
        />
      ) : null}
      {props.kicker ? (
        <p className="mb-6 text-sm tracking-[0.28em] text-muted uppercase">{text(props.kicker)}</p>
      ) : null}
      <h1 className="font-heading text-6xl leading-[1.02] text-balance sm:text-7xl md:text-8xl">
        {text(props.title) || eventHeadline(ctx)}
      </h1>
      {subtitle ? (
        <p className="font-heading mt-4 text-2xl italic sm:text-3xl">{subtitle}</p>
      ) : null}
      <Ornament
        kind={tokens.ornament === 'none' ? 'geometric' : tokens.ornament}
        className="my-8"
      />
      {event.starts_at ? (
        <p className="font-heading text-2xl first-letter:uppercase sm:text-3xl">
          <time dateTime={event.starts_at}>
            {formatEventDate(event.starts_at, locale, event.timezone)}
            {' · '}
            {formatEventTime(event.starts_at, locale, event.timezone)}
          </time>
        </p>
      ) : null}
      {place ? (
        <p className="mt-3 text-lg text-muted">
          {[place.name, place.address.split(',').at(-1)?.trim()].filter(Boolean).join(' · ')}
        </p>
      ) : null}
    </header>
  )
}
