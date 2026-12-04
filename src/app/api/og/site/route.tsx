import { ImageResponse } from 'next/og'
import { getTranslations } from 'next-intl/server'

import { loadFont, OG_SIZE, SealMark } from '@/features/og/shared'

/** Imagem de pré-visualização do site (marca A): `/api/og/site?lang=pt|en`. */
const C = { paper: '#F6F0E4', ink: '#23201D', muted: '#6A6058', wine: '#8E1F2F', gold: '#C9A76B' }

export async function GET(request: Request) {
  const locale = new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'pt'
  const t = await getTranslations({ locale, namespace: 'site.og' })
  const title = t('title')
  const subtitle = t('subtitle')
  const [heading, body] = await Promise.all([
    loadFont('Cormorant Garamond', `RSVP STUDIO${title}`),
    loadFont('Inter', subtitle),
  ])
  return new ImageResponse(
    <div style={{ ...OG_SIZE, display: 'flex', padding: 36, background: C.paper, color: C.ink }}>
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 22,
          border: `2px solid ${C.gold}`,
          borderRadius: 12,
          padding: '0 80px',
          textAlign: 'center',
        }}
      >
        <SealMark color={C.wine} ink="#F2D9B8" size={120} />
        <div
          style={{
            display: 'flex',
            fontSize: 44,
            letterSpacing: 6,
            color: C.wine,
            fontFamily: heading ? 'Heading' : undefined,
          }}
        >
          RSVP STUDIO
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 76,
            lineHeight: 1.05,
            fontFamily: heading ? 'Heading' : undefined,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 30,
            color: C.muted,
            fontFamily: body ? 'Body' : 'sans-serif',
          }}
        >
          {subtitle}
        </div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        ...(heading ? [{ name: 'Heading', data: heading, weight: 500 as const }] : []),
        ...(body ? [{ name: 'Body', data: body, weight: 500 as const }] : []),
      ],
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
    },
  )
}
