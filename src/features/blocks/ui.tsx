import type { ReactNode } from 'react'

import { Seal } from '@/components/brand/seal'
import type { ThemeTokens } from '@/features/themes/schema'

/** Peças de UI partilhadas pelos blocos do convite (estilos em src/styles/invite.css). */

export function Section({
  id,
  title,
  children,
  ornament,
  className = '',
}: {
  id: string
  title?: string
  children: ReactNode
  ornament?: ThemeTokens['ornament']
  className?: string
}) {
  const headingId = `${id}-titulo`
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`reveal mx-auto w-full max-w-2xl px-6 py-14 text-center sm:py-20 ${className}`}
    >
      {ornament && ornament !== 'none' ? <Ornament kind={ornament} className="mb-5" /> : null}
      {title ? (
        <h2 id={headingId} className="font-heading mb-8 text-4xl leading-tight sm:text-5xl">
          {title}
        </h2>
      ) : null}
      {children}
    </section>
  )
}

export function Ornament({
  kind,
  className = '',
}: {
  kind: ThemeTokens['ornament']
  className?: string
}) {
  const base = `mx-auto block text-accent ${className}`
  switch (kind) {
    case 'seal':
      return (
        <span className={`${base} w-fit`} aria-hidden="true">
          <Seal
            size={30}
            wax="var(--c-primary)"
            ring="var(--c-primary)"
            ink="var(--c-on-primary)"
          />
        </span>
      )
    case 'floral':
      return (
        <svg className={base} width="96" height="24" viewBox="0 0 96 24" aria-hidden="true">
          <path d="M4 12h30M62 12h30" stroke="currentColor" strokeWidth="1.2" />
          <g fill="none" stroke="currentColor" strokeWidth="1.4">
            <circle cx="48" cy="12" r="3.5" />
            <path d="M48 8.5c-2-5 2-7 0-8M48 15.5c2 5-2 7 0 8M44.5 12c-5-2-7 2-8 0M51.5 12c5 2 7-2 8 0" />
          </g>
        </svg>
      )
    case 'botanical':
      return (
        <svg className={base} width="120" height="28" viewBox="0 0 120 28" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
            <path d="M10 18c30-10 70-10 100 0" />
            <path d="M34 14c-4-6-1-11 3-13 2 5 1 10-3 13ZM60 11c0-7 4-10 8-10 0 5-3 9-8 10ZM86 14c4-6 1-11-3-13-2 5-1 10 3 13Z" />
          </g>
        </svg>
      )
    case 'geometric':
      return (
        <svg className={base} width="96" height="16" viewBox="0 0 96 16" aria-hidden="true">
          <path d="M0 8h38M58 8h38" stroke="currentColor" strokeWidth="1" />
          <path d="M48 1l7 7-7 7-7-7z" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <path d="M48 5l3 3-3 3-3-3z" fill="currentColor" />
        </svg>
      )
    case 'confetti':
      return (
        <svg className={base} width="96" height="20" viewBox="0 0 96 20" aria-hidden="true">
          <g fill="currentColor">
            <circle cx="12" cy="10" r="3" />
            <rect
              x="26"
              y="4"
              width="6"
              height="6"
              rx="1"
              transform="rotate(20 29 7)"
              fill="var(--c-primary)"
            />
            <circle cx="48" cy="12" r="3.5" fill="var(--c-primary)" />
            <rect x="62" y="6" width="6" height="6" rx="1" transform="rotate(-25 65 9)" />
            <circle cx="84" cy="9" r="3" fill="var(--c-primary)" />
          </g>
        </svg>
      )
    default:
      return null
  }
}

type ButtonLinkProps = {
  href: string
  children: ReactNode
  variant?: 'primary' | 'secondary'
  external?: boolean
  download?: boolean
  ariaLabel?: string
}

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  external,
  download,
  ariaLabel,
}: ButtonLinkProps) {
  return (
    <a
      href={href}
      className={variant === 'primary' ? 'btn btn-primary' : 'btn btn-secondary'}
      aria-label={ariaLabel}
      download={download || undefined}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

export function Prose({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-lg leading-relaxed">
      {text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
    </div>
  )
}
