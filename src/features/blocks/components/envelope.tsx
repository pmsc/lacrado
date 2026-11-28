import { Seal } from '@/components/brand/seal'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { eventHeadline } from './hero'
import { Opening } from './opening.client'

/** Iniciais para o monograma: "Inês & Duarte" → "ID"; "Marta" → "M". */
export function monogramFrom(headline: string) {
  const words = headline.split(/\s*&\s*|\s+e\s+|\s+and\s+/i).filter(Boolean)
  const initials = words.map((w) => w.trim().charAt(0).toUpperCase()).join('')
  return initials.slice(0, 2) || 'L'
}

export function EnvelopeBlock({ props, ctx }: BlockComponentProps<BlockProps<'envelope'>>) {
  const theme = ctx.tokens.motion.envelope
  const variant = props.style ?? (theme === 'none' ? null : theme)
  if (!variant) return null
  const storageKey = `lacrado:aberto:${ctx.event.slug}`
  const monogram = props.monogram ?? monogramFrom(eventHeadline(ctx))

  return (
    <>
      {/* Sem JS, ou já aberto nesta sessão: não tapar o convite. */}
      <noscript>
        <style>{'.opening{display:none}'}</style>
      </noscript>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem(${JSON.stringify(storageKey)}))document.documentElement.dataset.opened="1"}catch(e){}`,
        }}
      />
      <Opening
        storageKey={storageKey}
        variant={variant}
        label={ctx.t(variant === 'seal' ? 'opening.seal' : 'opening.envelope')}
        hint={ctx.t('opening.hint')}
      >
        <span className="opening-envelope" aria-hidden="true">
          <span className="opening-flap" />
          <span className="opening-seal">
            <Seal
              size={variant === 'seal' ? 132 : 84}
              monogram={monogram}
              wax="var(--c-primary)"
              ring="color-mix(in srgb, var(--c-primary) 70%, black)"
              ink="var(--c-on-primary)"
            />
          </span>
        </span>
      </Opening>
    </>
  )
}
