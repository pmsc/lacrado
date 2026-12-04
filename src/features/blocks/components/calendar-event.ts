import type { CalendarEvent } from '@/lib/calendar/ics'

import type { BlockContext } from '../context'
import { eventHeadline, mainLocation } from '../headline'

/** Dados de calendário de um convite (usados pelo bloco e pela rota .ics). */
export function calendarEventFor(ctx: BlockContext): CalendarEvent | null {
  const { event } = ctx
  if (!event.starts_at) return null
  const place = mainLocation(ctx)
  return {
    uid: `${event.id}@rsvpstudio.app`,
    title: eventHeadline(ctx),
    start: new Date(event.starts_at),
    end: event.ends_at ? new Date(event.ends_at) : undefined,
    location: place ? [place.name, place.address].filter(Boolean).join(', ') : undefined,
  }
}
