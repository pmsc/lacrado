import type { CSSProperties, ReactNode } from 'react'

import { themeCssVariables } from '@/features/themes/css'
import { fontClassNames, fontVariable } from '@/features/themes/fonts'

import { FALLBACK_TOKENS } from './context'

/** Moldura com o tema da marca (ecrã de password, 404 dos convites). */
export function BrandShell({ children }: { children: ReactNode }) {
  const { fonts } = FALLBACK_TOKENS
  return (
    <div
      className={`invite ${fontClassNames([fonts.heading, fonts.body])}`}
      style={themeCssVariables(FALLBACK_TOKENS, fontVariable) as CSSProperties}
      data-texture="paper"
    >
      {children}
    </div>
  )
}
