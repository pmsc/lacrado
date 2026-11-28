import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { Section } from '../ui'
import { Countdown } from './countdown.client'

export function CountdownBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'countdown'>>) {
  const { event, t, text } = ctx
  if (!event.starts_at) return null
  const forms = (key: 'days' | 'hours' | 'minutes' | 'seconds') => [
    t(`countdown.${key}`, { count: 1 }),
    t(`countdown.${key}`, { count: 2 }),
  ]
  return (
    <Section id={id} title={text(props.title) || t('countdown.title')}>
      <Countdown
        target={event.starts_at}
        labels={{
          days: forms('days'),
          hours: forms('hours'),
          minutes: forms('minutes'),
          seconds: forms('seconds'),
          today: t('countdown.today'),
        }}
      />
    </Section>
  )
}
