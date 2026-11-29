import { ImageResponse } from 'next/og'

import { SEAL_PATH } from '@/components/brand/seal'
import { eventHeadline, mainLocation } from '@/features/blocks/headline'
import { getPublicEvent } from '@/features/events/public'
import { readableOn } from '@/features/themes/css'
import { buildBlockContext, effectiveLocale, FALLBACK_TOKENS } from '@/features/invite/context'
import { formatShortDate } from '@/features/invite/format'
import { isValidSlug } from '@/lib/reserved-slugs'

/**
 * Imagem de pré-visualização (WhatsApp, redes sociais): nomes, data e cores do tema.
 * `/api/og/<slug>?lang=pt`. Convites com password mostram só uma imagem genérica.
 */
const size = { width: 1200, height: 630 }

const fontCache = new Map<string, Promise<ArrayBuffer | null>>()

/** TTF do Google Fonts (sem user-agent de browser o Google devolve TTF). Opcional. */
function loadFont(family: string, text: string) {
  const key = `${family}:${text}`
  let font = fontCache.get(key)
  if (!font) {
    const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@500&text=${encodeURIComponent(text)}`
    font = fetch(url, { signal: AbortSignal.timeout(2500) })
      .then((r) => (r.ok ? r.text() : ''))
      .then((css) => css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1])
      .then((src) =>
        src ? fetch(src, { signal: AbortSignal.timeout(2500) }).then((r) => r.arrayBuffer()) : null,
      )
      .catch(() => null)
    fontCache.set(key, font)
    if (fontCache.size > 50) fontCache.delete(fontCache.keys().next().value!)
  }
  return font
}

function SealMark({ color, ink, size: s = 120 }: { color: string; ink: string; size?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 200 200">
      <path d={SEAL_PATH} fill={color} />
      <circle
        cx="100"
        cy="100"
        r="64"
        fill="none"
        stroke={ink}
        strokeOpacity="0.4"
        strokeWidth="4"
      />
      <path d="M82 60h18v62h28v16H82z" fill={ink} />
    </svg>
  )
}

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
        <div style={{ display: 'flex' }}>Lacrado</div>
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
      fonts: headingFont
        ? [{ name: 'Heading', data: headingFont, weight: 500, style: 'normal' }]
        : undefined,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    },
  )
}
