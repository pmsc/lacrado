import { describe, expect, it } from 'vitest'

import { isoToLocal, localToIso } from '@/lib/dates'

describe('datas no fuso do evento', () => {
  it('Lisboa no verão (UTC+1) e no inverno (UTC+0)', () => {
    expect(localToIso('2027-07-10T16:00', 'Europe/Lisbon')).toBe('2027-07-10T15:00:00.000Z')
    expect(localToIso('2027-01-10T16:00', 'Europe/Lisbon')).toBe('2027-01-10T16:00:00.000Z')
    expect(localToIso('2027-07-10T16:00', 'Atlantic/Azores')).toBe('2027-07-10T16:00:00.000Z')
  })
  it('ida e volta', () => {
    expect(isoToLocal('2027-07-10T15:00:00.000Z', 'Europe/Lisbon')).toBe('2027-07-10T16:00')
    expect(isoToLocal(localToIso('2027-03-28T12:30', 'Europe/Lisbon'), 'Europe/Lisbon')).toBe(
      '2027-03-28T12:30',
    )
    expect(isoToLocal(null, 'Europe/Lisbon')).toBe('')
    expect(localToIso('lixo', 'Europe/Lisbon')).toBeNull()
  })
})
