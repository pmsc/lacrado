import { describe, expect, it } from 'vitest'

import { buildIcs, googleCalendarUrl } from '@/lib/calendar/ics'
import { googleMapsUrl, osmEmbedUrl, wazeUrl } from '@/lib/maps'

const event = {
  uid: 'abc@rsvpstudio.app',
  title: 'Inês & Duarte',
  location: 'Capela, Sintra; Portugal',
  start: new Date('2027-09-18T15:00:00Z'),
}

describe('.ics', () => {
  const ics = buildIcs(event, new Date('2026-01-01T00:00:00Z'))

  it('tem a estrutura RFC 5545 com CRLF', () => {
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics).toContain('DTSTART:20270918T150000Z')
    expect(ics).toContain('DTSTAMP:20260101T000000Z')
  })

  it('sem fim definido assume 4 horas', () => {
    expect(ics).toContain('DTEND:20270918T190000Z')
  })

  it('escapa vírgulas e pontos e vírgulas', () => {
    expect(ics).toContain(String.raw`LOCATION:Capela\, Sintra\; Portugal`)
  })

  it('dobra linhas compridas a 75 octetos', () => {
    const long = buildIcs({ ...event, description: 'á'.repeat(100) })
    for (const line of long.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
  })
})

describe('links de calendário e mapas', () => {
  it('Google Calendar', () => {
    const url = new URL(googleCalendarUrl(event))
    expect(url.searchParams.get('dates')).toBe('20270918T150000Z/20270918T190000Z')
    expect(url.searchParams.get('text')).toBe('Inês & Duarte')
  })

  it('Google Maps e Waze com coordenadas ou morada', () => {
    const withCoords = { address: 'Sintra', lat: 38.79, lng: -9.39 }
    expect(googleMapsUrl(withCoords)).toContain('query=38.79%2C-9.39')
    expect(wazeUrl(withCoords)).toContain('ll=38.79,-9.39')
    expect(googleMapsUrl({ address: 'Rua do Cais, Porto' })).toContain('Rua%20do%20Cais')
    expect(osmEmbedUrl({ address: 'x' })).toBeNull()
    expect(osmEmbedUrl(withCoords)).toContain('marker=38.79%2C-9.39')
  })
})
