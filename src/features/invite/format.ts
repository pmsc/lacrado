/** Formatação de datas do convite no fuso do evento e na língua do convite. */

const BCP47: Record<string, string> = { pt: 'pt-PT', en: 'en-GB' }

export function bcp47(locale: string) {
  return BCP47[locale] ?? locale
}

export function formatEventDate(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(bcp47(locale), {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(new Date(iso))
}

export function formatShortDate(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(bcp47(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone,
  }).format(new Date(iso))
}

export function formatEventTime(iso: string, locale: string, timeZone: string) {
  return new Intl.DateTimeFormat(bcp47(locale), {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(iso))
}
