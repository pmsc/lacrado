/**
 * Selo de cera do RSVP Studio (direção visual A · Lacre — ver docs/brand/).
 * SVG próprio, sem dependências: serve de logótipo, favicon e de selo na abertura
 * animada dos convites (com as cores do tema).
 */

/** Contorno irregular do selo (cera derretida), num viewBox 0 0 200 200. */
export const SEAL_PATH =
  'M198.0,100.0 189.7,120.5 187.6,142.2 167.4,153.8 162.0,177.8 139.7,182.3 121.3,193.5 100.0,187.1 77.6,198.1 60.9,181.3 40.7,174.4 30.8,155.2 9.0,143.8 13.5,119.7 4.9,100.0 12.2,80.0 9.3,56.3 31.8,45.6 40.3,25.1 60.4,17.7 77.8,2.9 100.0,13.7 121.6,5.3 139.9,17.1 161.2,23.3 167.2,46.4 188.9,57.2 189.5,79.6Z'

export const BRAND = {
  paper: '#F6F0E4',
  sheet: '#FFFCF6',
  wax: '#8E1F2F',
  waxDark: '#6E1623',
  waxLight: '#B5464F',
  charcoal: '#23201D',
  stone: '#6A6058',
  gold: '#C9A76B',
  cream: '#F2D9B8',
} as const

type SealProps = {
  size?: number
  /** Letra(s) no centro (1–2 caracteres). */
  monogram?: string
  wax?: string
  ring?: string
  ink?: string
  /** Texto acessível; sem ele o selo é decorativo (aria-hidden). */
  title?: string
  className?: string
}

export function Seal({
  size = 48,
  monogram = 'R',
  wax = BRAND.wax,
  ring = BRAND.waxDark,
  ink = BRAND.cream,
  title,
  className,
}: SealProps) {
  const fontSize = monogram.length > 1 ? 64 : 88
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d={SEAL_PATH} style={{ fill: wax }} />
      <circle cx="100" cy="100" r="64" fill="none" style={{ stroke: ring }} strokeWidth="5" />
      <circle
        cx="100"
        cy="100"
        r="54"
        fill="none"
        style={{ stroke: ink }}
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <text
        x="100"
        y={monogram.length > 1 ? 122 : 128}
        textAnchor="middle"
        style={{
          fontFamily: 'var(--theme-heading, var(--font-brand-serif)), Georgia, serif',
          fill: ink,
        }}
        fontSize={fontSize}
        fontWeight="600"
      >
        {monogram}
      </text>
    </svg>
  )
}

/** Logótipo horizontal: selo + "RSVP Studio". */
export function Wordmark({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-3">
      <Seal size={size} />
      <span className="font-serif text-2xl font-semibold whitespace-nowrap text-primary">
        RSVP Studio
      </span>
    </span>
  )
}
