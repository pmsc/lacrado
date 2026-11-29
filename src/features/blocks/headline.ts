import type { BlockContext } from './context'
import { locationSchema, readDetail } from './values'

/** Título, local principal e monograma de um convite (partilhados por blocos, OG e .ics). */

type HeadlineContext = Pick<BlockContext, 'event' | 'text'> & {
  t: (key: 'meta.fallbackTitle') => string
}

/** Título por omissão a partir dos dados do tipo de evento. */
export function eventHeadline(ctx: HeadlineContext) {
  const d = ctx.event.details
  const str = (k: string) => (typeof d[k] === 'string' ? (d[k] as string).trim() : '')
  if (str('partner_1_name') && str('partner_2_name')) {
    return `${str('partner_1_name')} & ${str('partner_2_name')}`
  }
  return (
    str('celebrant_name') ||
    str('child_name') ||
    ctx.text(d.title) ||
    str('company') ||
    str('host_name') ||
    ctx.t('meta.fallbackTitle')
  )
}

export function mainLocation(ctx: HeadlineContext) {
  const d = ctx.event.details
  return (
    readDetail(d, 'ceremony', locationSchema) ??
    readDetail(d, 'venue', locationSchema) ??
    readDetail(d, 'church', locationSchema) ??
    readDetail(d, 'reception', locationSchema)
  )
}

/** Iniciais para o monograma: "Inês & Duarte" → "ID"; "Marta" → "M". */
export function monogramFrom(headline: string) {
  const words = headline.split(/\s*&\s*|\s+e\s+|\s+and\s+/i).filter(Boolean)
  const initials = words.map((w) => w.trim().charAt(0).toUpperCase()).join('')
  return initials.slice(0, 2) || 'L'
}
