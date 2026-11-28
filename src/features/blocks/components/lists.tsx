import type { BlockComponentProps } from '../context'
import { blockPropsSchemas, type BlockProps } from '../props'
import { ButtonLink, Section } from '../ui'
import { readDetail } from '../values'

const accommodationItems = blockPropsSchemas.accommodation.shape.items.unwrap()
const faqItems = blockPropsSchemas.faq.shape.items.unwrap()
const contactItems = blockPropsSchemas.contacts.shape.items.unwrap()

export function AccommodationBlock({
  id,
  props,
  ctx,
}: BlockComponentProps<BlockProps<'accommodation'>>) {
  const items =
    props.items ?? readDetail(ctx.event.details, 'accommodation', accommodationItems) ?? []
  if (items.length === 0) return null
  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('accommodation.title')}
      ornament={ctx.tokens.ornament}
    >
      <ul className="grid gap-4 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={i} className="card flex flex-col items-center gap-3 p-6">
            <h3 className="font-heading text-2xl">{item.name}</h3>
            {ctx.text(item.notes) ? <p className="text-muted">{ctx.text(item.notes)}</p> : null}
            {item.url ? (
              <ButtonLink href={item.url} external variant="secondary">
                {ctx.t('accommodation.website')}
              </ButtonLink>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}

export function FaqBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'faq'>>) {
  const items = props.items ?? readDetail(ctx.event.details, 'faq', faqItems) ?? []
  if (items.length === 0) return null
  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('faq.title')}
      ornament={ctx.tokens.ornament}
    >
      <div className="space-y-3 text-left">
        {items.map((item, i) => (
          <details key={i} className="card group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
              {ctx.text(item.question)}
              <span
                aria-hidden="true"
                className="text-2xl text-primary transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 leading-relaxed text-muted">{ctx.text(item.answer)}</p>
          </details>
        ))}
      </div>
    </Section>
  )
}

export function ContactsBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'contacts'>>) {
  const items = props.items ?? readDetail(ctx.event.details, 'contacts', contactItems) ?? []
  if (items.length === 0) return null
  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('contacts.title')}
      ornament={ctx.tokens.ornament}
    >
      <ul className="flex flex-wrap justify-center gap-4">
        {items.map((item, i) => (
          <li key={i} className="card flex min-w-48 flex-col items-center gap-2 p-5">
            <span className="font-heading text-2xl">{item.name}</span>
            {item.phone ? (
              <a
                href={`tel:${item.phone.replace(/\s+/g, '')}`}
                className="link"
                aria-label={ctx.t('contacts.call', { name: item.name })}
              >
                {item.phone}
              </a>
            ) : null}
            {item.email ? (
              <a
                href={`mailto:${item.email}`}
                className="link"
                aria-label={ctx.t('contacts.email', { name: item.name })}
              >
                {item.email}
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}
