import { Seal } from '@/components/brand/seal'
import { clientEnv } from '@/lib/env/client'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'

export function FooterBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'footer'>>) {
  const text = ctx.text(props.text)
  return (
    <footer
      id={id}
      className="mt-10 border-t border-[color:var(--c-accent)] px-6 py-12 text-center"
    >
      {text ? <p className="font-heading mb-6 text-2xl">{text}</p> : null}
      <a
        href={clientEnv.NEXT_PUBLIC_SITE_URL}
        className="hover:text-ink inline-flex items-center gap-2 text-sm text-muted"
      >
        <Seal size={20} />
        {ctx.t('footer.madeWith')}
      </a>
    </footer>
  )
}
