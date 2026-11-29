import type { BlockComponentProps } from '../context'
import { blockPropsSchemas, type BlockProps } from '../props'
import { Section } from '../ui'
import { readDetail } from '../values'

const itemsSchema = blockPropsSchemas.schedule.shape.items.unwrap()

export function ScheduleBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'schedule'>>) {
  const items = props.items ?? readDetail(ctx.event.details, 'schedule', itemsSchema) ?? []
  if (items.length === 0) return null
  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('schedule.title')}
      ornament={ctx.tokens.ornament}
    >
      <ol className="mx-auto max-w-md space-y-0 text-left">
        {items.map((item, i) => (
          <li
            key={i}
            className="relative grid grid-cols-[4.5rem_1fr] gap-4 border-l border-accent py-4 pl-6"
          >
            <span
              aria-hidden="true"
              className="absolute top-6 -left-[5px] size-2.5 rounded-full bg-primary"
            />
            <span className="font-heading text-xl tabular-nums">{item.time ?? ''}</span>
            <span>
              <span className="block text-lg font-semibold">{ctx.text(item.title)}</span>
              {ctx.text(item.description) ? (
                <span className="block text-muted">{ctx.text(item.description)}</span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
    </Section>
  )
}
