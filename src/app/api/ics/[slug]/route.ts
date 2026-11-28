import { calendarEventFor } from '@/features/blocks/components/calendar-event'
import { getVisibleEvent } from '@/features/events/resolve'
import { buildBlockContext, effectiveLocale } from '@/features/invite/context'
import { buildIcs } from '@/lib/calendar/ics'
import { isValidSlug } from '@/lib/reserved-slugs'

/** Ficheiro .ics de um convite: `/api/ics/<slug>?lang=pt` (funciona em qualquer host). */
export async function GET(request: Request, { params }: RouteContext<'/api/ics/[slug]'>) {
  const { slug } = await params
  if (!isValidSlug(slug)) return new Response('Not found', { status: 404 })
  const event = await getVisibleEvent(slug)
  if (!event) return new Response('Not found', { status: 404 })

  const lang = new URL(request.url).searchParams.get('lang') ?? event.default_locale
  const locale = effectiveLocale(event, lang) ?? event.default_locale
  const cal = calendarEventFor(await buildBlockContext(event, locale))
  if (!cal) return new Response('Not found', { status: 404 })

  return new Response(buildIcs(cal), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${slug}.ics"`,
      'Cache-Control': event.has_password ? 'private, no-store' : 'public, max-age=300',
      'X-Robots-Tag': 'noindex',
    },
  })
}
