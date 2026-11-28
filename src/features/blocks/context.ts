import type { getTranslations } from 'next-intl/server'

import type { PublicEvent } from '@/features/events/schema'
import type { ThemeTokens } from '@/features/themes/schema'

export type InviteTranslator = Awaited<ReturnType<typeof getTranslations<'invite'>>>

/** Tudo o que um bloco precisa para se desenhar (passado pelo renderer). */
export type BlockContext = {
  event: PublicEvent
  /** Língua efetiva do convite (uma de `event.locales`). */
  locale: string
  tokens: ThemeTokens
  t: InviteTranslator
  /** Resolve um texto simples ou traduzido na língua do convite. */
  text: (value: unknown) => string
  /** Prefixo dos pedidos à API a partir do convite (ex.: `/api/ics/<slug>`). */
  apiBase: string
}

export type BlockComponentProps<P> = { id: string; props: P; ctx: BlockContext }
