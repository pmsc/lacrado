/**
 * Famílias (Google Fonts) que os temas podem usar. Cada uma tem de estar carregada
 * em fonts.ts (o TypeScript garante-o); os testes garantem que os temas do
 * catálogo só usam estas.
 */
export const THEME_FONT_FAMILIES = [
  'Cormorant Garamond',
  'Cormorant',
  'Playfair Display',
  'Bodoni Moda',
  'Fraunces',
  'Italiana',
  'Quicksand',
  'Inter',
  'Lato',
  'Nunito Sans',
  'DM Sans',
  'Jost',
  'Nunito',
  'Space Grotesk',
  'Libre Baskerville',
] as const

export type ThemeFontFamily = (typeof THEME_FONT_FAMILIES)[number]
