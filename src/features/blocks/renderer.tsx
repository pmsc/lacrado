import type { ComponentType } from 'react'

import type { BlockComponentProps, BlockContext } from './context'
import { isBlockAllowed } from './gating'
import { blockRegistry } from './registry'
import { blockInstanceSchema } from './schema'

/**
 * Desenha os blocos de um convite, pela ordem guardada. Blocos escondidos ou fora
 * do pacote (feature flags) são ignorados; um bloco com conteúdo inválido é saltado (e registado), sem derrubar
 * o resto da página.
 */
export function PageRenderer({ ctx }: { ctx: BlockContext }) {
  return ctx.event.blocks.map((raw, index) => {
    const block = blockInstanceSchema.safeParse(raw)
    if (!block.success) {
      console.warn(`[convite ${ctx.event.slug}] bloco ${index} inválido`, block.error.issues)
      return null
    }
    const { id, type, visible, props } = block.data
    if (!visible || !isBlockAllowed(type, ctx.features)) return null
    const entry = blockRegistry[type]
    const parsed = entry.propsSchema.safeParse(props)
    if (!parsed.success) {
      console.warn(
        `[convite ${ctx.event.slug}] props inválidas no bloco ${id}`,
        parsed.error.issues,
      )
      return null
    }
    const Component = entry.Component as ComponentType<BlockComponentProps<unknown>>
    return <Component key={id} id={id} props={parsed.data} ctx={ctx} />
  })
}
