/**
 * Conversões entre um <input type="datetime-local"> ("2027-10-02T16:00", sem fuso)
 * e um instante ISO, no fuso do evento (ex.: Europe/Lisbon), independentemente do
 * fuso do servidor ou do browser. Funções puras (testadas em tests/unit/dates.test.ts).
 */

function offsetMinutes(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  )
  return (asUtc - date.getTime()) / 60_000
}

/** "2027-10-02T16:00" em Europe/Lisbon → "2027-10-02T15:00:00.000Z". */
export function localToIso(local: string, timeZone: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local)
  if (!m) return null
  const guess = Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!)
  // Duas passagens resolvem as mudanças de hora (o offset depende do próprio instante).
  let utc = guess - offsetMinutes(new Date(guess), timeZone) * 60_000
  utc = guess - offsetMinutes(new Date(utc), timeZone) * 60_000
  return new Date(utc).toISOString()
}

/** Instante ISO → "2027-10-02T16:00" no fuso do evento (para o input). */
export function isoToLocal(iso: string | null | undefined, timeZone: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const shifted = new Date(date.getTime() + offsetMinutes(date, timeZone) * 60_000)
  return shifted.toISOString().slice(0, 16)
}
