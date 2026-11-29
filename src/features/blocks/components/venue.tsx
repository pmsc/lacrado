import { googleMapsUrl, osmEmbedUrl, wazeUrl } from '@/lib/maps'

import type { BlockComponentProps, BlockContext } from '../context'
import type { BlockProps } from '../props'
import { ButtonLink, Section } from '../ui'
import { locationSchema, readDetail, type Location } from '../values'
import { MapEmbed } from './map-embed.client'

type Venue = Location & { label: string; time?: string }

/** Locais por omissão a partir de `details` (cerimónia/copo-d'água ou local único). */
function venuesFromDetails(ctx: BlockContext): Venue[] {
  const d = ctx.event.details
  const time = (k: string) => (typeof d[k] === 'string' ? (d[k] as string) : undefined)
  const out: Venue[] = []
  const ceremony = readDetail(d, 'ceremony', locationSchema)
  const reception = readDetail(d, 'reception', locationSchema)
  const venue = readDetail(d, 'venue', locationSchema)
  const church = readDetail(d, 'church', locationSchema)
  const lunch = readDetail(d, 'lunch', locationSchema)
  if (church) out.push({ ...church, label: ctx.t('venue.church') })
  if (lunch) out.push({ ...lunch, label: ctx.t('venue.lunch'), time: time('lunch_time') })
  if (ceremony)
    out.push({ ...ceremony, label: ctx.t('venue.ceremony'), time: time('ceremony_time') })
  if (reception)
    out.push({ ...reception, label: ctx.t('venue.reception'), time: time('reception_time') })
  if (venue) out.push({ ...venue, label: ctx.t('venue.venue') })
  return out
}

export function VenueBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'venue'>>) {
  const venues: Venue[] =
    props.locations?.map((l) => ({ ...l, label: ctx.text(l.label) })) ?? venuesFromDetails(ctx)
  if (venues.length === 0) return null

  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('venue.title')}
      ornament={ctx.tokens.ornament}
    >
      <div className="grid gap-6">
        {venues.map((v, i) => {
          const embed = osmEmbedUrl(v)
          const name = v.name ?? v.address
          return (
            <article key={i} className="card p-6 sm:p-8">
              {v.label ? (
                <p className="text-sm tracking-[0.2em] text-muted uppercase">
                  {v.label}
                  {v.time ? ` · ${v.time}` : ''}
                </p>
              ) : null}
              <h3 className="font-heading mt-2 text-3xl">{name}</h3>
              {v.name ? <p className="mt-1 text-muted">{v.address}</p> : null}
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <ButtonLink href={googleMapsUrl(v)} external>
                  {ctx.t('venue.maps')}
                </ButtonLink>
                <ButtonLink href={wazeUrl(v)} external variant="secondary">
                  {ctx.t('venue.waze')}
                </ButtonLink>
                {embed ? (
                  <MapEmbed
                    src={embed}
                    title={ctx.t('venue.mapTitle', { name })}
                    label={ctx.t('venue.showMap')}
                  />
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </Section>
  )
}
