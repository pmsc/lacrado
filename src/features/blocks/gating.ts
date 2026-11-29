import type { Features } from '@/lib/features'

import type { BlockType } from './schema'

/**
 * O que cada pacote pode mostrar (spec: "Pacotes"). Decide-se só por feature flags,
 * nunca pelo nome do pacote.
 */

/** Secções do nível "essencial": capa, detalhes, local e formulário. */
export const ESSENTIAL_BLOCKS: readonly BlockType[] = [
  'hero',
  'text',
  'info',
  'schedule',
  'venue',
  'dress_code',
  'contacts',
  'form',
  'footer',
]

/** Blocos que dependem de um extra próprio. */
const BLOCK_FEATURE: Partial<Record<BlockType, 'countdown' | 'calendar' | 'seal_animation'>> = {
  countdown: 'countdown',
  calendar: 'calendar',
  envelope: 'seal_animation',
}

export function isBlockAllowed(type: BlockType, features: Features) {
  const flag = BLOCK_FEATURE[type]
  if (flag) return features[flag]
  return features.section_level !== 'essential' || ESSENTIAL_BLOCKS.includes(type)
}

/** Línguas do convite dentro do limite do pacote (a língua por defeito vem sempre primeiro). */
export function allowedLocales(locales: string[], defaultLocale: string, features: Features) {
  const ordered = [defaultLocale, ...locales.filter((l) => l !== defaultLocale)]
  return features.max_locales === null ? ordered : ordered.slice(0, features.max_locales)
}
