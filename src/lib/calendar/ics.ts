/**
 * Ficheiro de calendário (.ics, RFC 5545) e link "Adicionar ao Google Calendar".
 * Funções puras (testadas em tests/unit/calendar.test.ts).
 */

export type CalendarEvent = {
  uid: string
  title: string
  description?: string
  location?: string
  start: Date
  /** Sem fim definido: assume-se a duração por defeito (4 horas). */
  end?: Date
  url?: string
}

const DEFAULT_DURATION_MS = 4 * 60 * 60 * 1000

/** 2027-09-18T15:00:00Z → 20270918T150000Z */
function formatUtc(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

function escapeText(value: string) {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1')
}

/** Linhas com mais de 75 octetos são dobradas (continuação começa com espaço). */
function fold(line: string) {
  const bytes = new TextEncoder().encode(line)
  if (bytes.length <= 75) return line
  const out: string[] = []
  let current = ''
  for (const char of line) {
    const limit = out.length === 0 ? 75 : 74
    if (new TextEncoder().encode(current + char).length > limit) {
      out.push(current)
      current = char
    } else {
      current += char
    }
  }
  out.push(current)
  return out.join('\r\n ')
}

function endOf(event: CalendarEvent) {
  return event.end ?? new Date(event.start.getTime() + DEFAULT_DURATION_MS)
}

export function buildIcs(event: CalendarEvent, now = new Date()) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RSVP Studio//Convites//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatUtc(event.start)}`,
    `DTEND:${formatUtc(endOf(event))}`,
    `SUMMARY:${escapeText(event.title)}`,
    event.description ? `DESCRIPTION:${escapeText(event.description)}` : null,
    event.location ? `LOCATION:${escapeText(event.location)}` : null,
    event.url ? `URL:${event.url}` : null,
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter((l): l is string => l !== null)
  return `${lines.map(fold).join('\r\n')}\r\n`
}

export function googleCalendarUrl(event: CalendarEvent) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${formatUtc(event.start)}/${formatUtc(endOf(event))}`,
  })
  if (event.description) params.set('details', event.description)
  if (event.location) params.set('location', event.location)
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
