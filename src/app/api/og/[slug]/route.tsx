import { ImageResponse } from 'next/og'

import { eventHeadline, mainLocation } from '@/features/blocks/headline'
import { getPublicEvent } from '@/features/events/public'
import { readableOn } from '@/features/themes/css'
import { buildBlockContext, effectiveLocale, FALLBACK_TOKENS } from '@/features/invite/context'
import { formatShortDate } from '@/features/invite/format'
import { loadFont, OG_SIZE, SealMark } from '@/features/og/shared'
import { isValidSlug } from '@/lib/reserved-slugs'

/**
 * Imagem de pré-visualização (WhatsApp, redes sociais): nomes, data e cores do tema.
 * `/api/og/<slug>?lang=pt`. Convites com password mostram só uma imagem genérica.
 */
const size = OG_SIZE

export async function GET(request: Request, { params }: RouteContext<'/api/og/[slug]'>) {
  const { slug } = await params
  const event = isValidSlug(slug) ? await getPublicEvent(slug) : null

  if (!event || event.locked) {
    const t = FALLBACK_TOKENS.colors
    return new ImageResponse(
      <div
        style={{
          ...size,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          background: t.background,
          color: t.text,
          fontSize: 56,
        }}
      >
        <SealMark color={t.primary} ink="#F2D9B8" size={180} />
        <div style={{ display: 'flex' }}>RSVP Studio</div>
      </div>,
      { ...size, headers: { 'Cache-Control': 'public, max-age=3600' } },
    )
  }

  const lang = new URL(request.url).searchParams.get('lang') ?? event.default_locale
  const locale = effectiveLocale(event, lang) ?? event.default_locale
  const ctx = await buildBlockContext(event, locale)
  const { colors, fonts } = ctx.tokens
  const title = eventHeadline(ctx)
  const place = mainLocation(ctx)
  const date = event.starts_at ? formatShortDate(event.starts_at, locale, event.timezone) : ''
  const subtitle = [date, place?.name].filter(Boolean).join(' · ')
  const [headingFont, bodyFont] = await Promise.all([
    loadFont(fonts.heading, title),
    subtitle ? loadFont(fonts.body, subtitle) : null,
  ])

  return new ImageResponse(
    <div
      style={{
        ...size,
        display: 'flex',
        padding: 36,
        background: colors.background,
        color: colors.text,
      }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          border: `2px solid ${colors.accent}`,
          borderRadius: 12,
          gap: 20,
          padding: '0 60px',
          textAlign: 'center',
        }}
      >
        <SealMark color={colors.primary} ink={readableOn(colors.primary)} size={110} />
        <div
          style={{
            display: 'flex',
            fontSize: title.length > 22 ? 84 : 108,
            lineHeight: 1.05,
            fontFamily: headingFont ? 'Heading' : undefined,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              display: 'flex',
              fontSize: 36,
              color: colors.muted,
              fontFamily: bodyFont ? 'Body' : 'sans-serif',
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        ...(headingFont ? [{ name: 'Heading', data: headingFont, weight: 500 as const }] : []),
        ...(bodyFont ? [{ name: 'Body', data: bodyFont, weight: 500 as const }] : []),
      ],
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    },
  )
}
