import 'server-only'

import { SEAL_PATH } from '@/components/brand/seal'

/** Peças partilhadas pelas imagens de pré-visualização (convites e site). */
export const OG_SIZE = { width: 1200, height: 630 }

const fontCache = new Map<string, Promise<ArrayBuffer | null>>()

/** TTF do Google Fonts (sem user-agent de browser o Google devolve TTF). Opcional. */
export function loadFont(family: string, text: string) {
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

export function SealMark({
  color,
  ink,
  size: s = 120,
}: {
  color: string
  ink: string
  size?: number
}) {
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
      <path
        d="M78 58H113C128 58 137 68 137 81C137 92 131 100 121 103L138 144H116L101.5 106H98V144H78ZM98 74V91H112C117 91 120 87.5 120 82.5C120 77.5 117 74 112 74Z"
        fill={ink}
        fillRule="evenodd"
      />
    </svg>
  )
}
