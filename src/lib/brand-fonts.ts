import { Cormorant_Garamond, Inter } from 'next/font/google'

/**
 * Fontes da marca RSVP Studio (direção A): Cormorant Garamond nos títulos, Inter no corpo.
 * Usadas no marketing, login, Studio e admin. Os convites usam as fontes do tema.
 */
export const brandSerif = Cormorant_Garamond({
  variable: '--font-brand-serif',
  subsets: ['latin'],
  weight: ['500', '600'],
  style: ['normal', 'italic'],
  display: 'swap',
})

export const brandSans = Inter({
  variable: '--font-brand-sans',
  subsets: ['latin'],
  display: 'swap',
})

export const brandFontVariables = `${brandSerif.variable} ${brandSans.variable}`
