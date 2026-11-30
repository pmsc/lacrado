import type { ReactNode } from 'react'

import { Seal } from '@/components/brand/seal'

/** Peças do site de marketing (direção A · Lacre). */

export function Section({
  id,
  title,
  subtitle,
  children,
  className = '',
}: {
  id?: string
  title?: string
  subtitle?: string
  children: ReactNode
  className?: string
}) {
  const headingId = id ? `${id}-titulo` : undefined
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={`mx-auto w-full max-w-6xl px-5 py-16 sm:py-20 ${className}`}
    >
      {title ? (
        <header className="mb-10 max-w-2xl space-y-3">
          <h2
            id={headingId}
            className="font-serif text-4xl leading-tight font-semibold sm:text-5xl"
          >
            {title}
          </h2>
          {subtitle ? <p className="text-lg text-muted-foreground">{subtitle}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  )
}

export function PageIntro({ title, intro }: { title: string; intro: string }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-5 pt-14 pb-4 sm:pt-20">
      <h1 className="font-serif text-5xl leading-[1.05] font-semibold sm:text-6xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted-foreground">{intro}</p>
    </div>
  )
}

/** Envelope com o selo (ilustração do hero, só CSS/SVG). */
export function SealedEnvelope({ className = '' }: { className?: string }) {
  return (
    <div
      className={`relative aspect-[4/3] w-full max-w-md rounded-md border bg-card shadow-[0_30px_60px_-30px_rgba(35,32,29,0.45)] ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 400 300"
        className="absolute inset-0 size-full text-border"
        preserveAspectRatio="none"
      >
        <path d="M0 0 L200 165 L400 0" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M0 300 L160 140 M400 300 L240 140"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center pt-[14%]">
        <Seal size={108} />
      </div>
    </div>
  )
}

/** Telemóvel com um convite em miniatura (ilustração, conteúdo fictício). */
export function PhoneInvite({
  names,
  date,
  place,
  cta,
}: {
  names: string
  date: string
  place: string
  cta: string
}) {
  return (
    <div
      className="w-[230px] rounded-[2.2rem] border-[9px] border-foreground bg-background p-5 text-center shadow-xl"
      aria-hidden="true"
    >
      <p className="text-[10px] tracking-[0.25em] text-muted-foreground uppercase">♥</p>
      <p className="mt-3 font-serif text-3xl leading-tight">{names}</p>
      <div className="mx-auto my-3 w-fit">
        <Seal size={26} />
      </div>
      <p className="font-serif text-base italic">{date}</p>
      <p className="mt-1 text-xs text-muted-foreground">{place}</p>
      <p className="mt-4 inline-block rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground">
        {cta}
      </p>
    </div>
  )
}
