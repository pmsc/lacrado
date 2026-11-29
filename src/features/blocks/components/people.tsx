import Image from 'next/image'

import type { BlockComponentProps } from '../context'
import { blockPropsSchemas, type BlockProps } from '../props'
import { Section } from '../ui'
import { readDetail } from '../values'

const items = blockPropsSchemas.people.shape.items.unwrap()

/** De onde vêm as pessoas quando o bloco não tem conteúdo próprio, por tipo de evento. */
const SOURCES = [
  { key: 'trainers', title: 'people.trainers' },
  { key: 'speakers', title: 'people.speakers' },
  { key: 'godparents', title: 'people.godparents' },
] as const

export function PeopleBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'people'>>) {
  const source = SOURCES.find((s) => (readDetail(ctx.event.details, s.key, items)?.length ?? 0) > 0)
  const people =
    props.items ?? (source ? readDetail(ctx.event.details, source.key, items) : undefined) ?? []
  if (people.length === 0) return null
  const title = ctx.text(props.title) || ctx.t(source?.title ?? 'people.default')

  return (
    <Section id={id} title={title} ornament={ctx.tokens.ornament}>
      <ul className={`grid gap-4 ${people.length > 1 ? 'sm:grid-cols-2' : ''}`}>
        {people.map((person, i) => (
          <li key={i} className="card flex flex-col items-center gap-3 p-6">
            {person.photo ? (
              <Image
                src={person.photo}
                alt=""
                width={112}
                height={112}
                className="size-28 rounded-full object-cover"
                unoptimized={person.photo.endsWith('.svg')}
              />
            ) : null}
            <h3 className="font-heading text-2xl">{person.name}</h3>
            {ctx.text(person.role) ? (
              <p className="text-sm tracking-widest text-muted uppercase">
                {ctx.text(person.role)}
              </p>
            ) : null}
            {ctx.text(person.bio) ? (
              <p className="leading-relaxed text-muted">{ctx.text(person.bio)}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}
