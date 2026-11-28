import { googleCalendarUrl } from '@/lib/calendar/ics'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { ButtonLink, Section } from '../ui'
import { calendarEventFor } from './calendar-event'

export function CalendarBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'calendar'>>) {
  const cal = calendarEventFor(ctx)
  if (!cal) return null
  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('calendar.title')}
      ornament={ctx.tokens.ornament}
    >
      <div className="flex flex-wrap justify-center gap-3">
        <ButtonLink href={googleCalendarUrl(cal)} external>
          {ctx.t('calendar.google')}
        </ButtonLink>
        <ButtonLink
          href={`${ctx.apiBase}/ics/${ctx.event.slug}?lang=${ctx.locale}`}
          variant="secondary"
          download
        >
          {ctx.t('calendar.ics')}
        </ButtonLink>
      </div>
    </Section>
  )
}
