import { headers } from 'next/headers'
import { z } from 'zod'

import { getVisibleEvent } from '@/features/events/resolve'
import { clientIp } from '@/lib/anti-spam'
import { getEventFeatures } from '@/lib/features'
import { rateLimit } from '@/lib/rate-limit'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * Chamado pelo convite no browser (a página está em cache, por isso a contagem não pode
 * ser feita no render): conta uma visita (agregada por dia, sem dados pessoais) e, com um
 * link pessoal (`?g=<token>`), regista a abertura do convidado e devolve o nome dele para
 * o convite o cumprimentar e pré-preencher o RSVP. Não usa cookies.
 */
const bodySchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,63}$/),
  g: z
    .string()
    .regex(/^[a-z0-9-]{8,64}$/)
    .optional(),
})

const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless/i

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 })
  const { slug, g } = parsed.data

  const h = await headers()
  if (!rateLimit(`track:${clientIp(h)}`, 60, 60_000).ok) {
    return Response.json({ error: 'rate_limited' }, { status: 429 })
  }
  const event = await getVisibleEvent(slug)
  if (!event) return Response.json({ error: 'not_found' }, { status: 404 })

  const admin = createAdminClient()
  const isBot = BOT_UA.test(h.get('user-agent') ?? '')
  if (!isBot) await admin.rpc('track_view', { p_slug: slug })

  const features = getEventFeatures(event.features, {})
  if (!g || !features.guest_links) return Response.json({ guest: null })
  const { data } = await admin.rpc('guest_open', {
    p_slug: slug,
    p_token: g,
    p_track: features.open_tracking && !isBot,
  })
  const guest = data as { name: string; max_party: number; responded: boolean } | null
  return Response.json(
    {
      guest: guest
        ? { name: guest.name, maxParty: guest.max_party, responded: guest.responded }
        : null,
    },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
