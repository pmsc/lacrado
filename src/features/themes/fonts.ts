import {
  Bodoni_Moda,
  Cormorant,
  Cormorant_Garamond,
  DM_Sans,
  Fraunces,
  Inter,
  Italiana,
  Jost,
  Lato,
  Libre_Baskerville,
  Nunito,
  Nunito_Sans,
  Playfair_Display,
  Quicksand,
  Space_Grotesk,
} from 'next/font/google'

import type { ThemeFontFamily } from './font-families'

/**
 * Fontes (Google Fonts, licença livre) disponíveis para os temas dos convites.
 * O next/font aloja-as no próprio site (sem pedidos ao Google em runtime).
 * `preload: false`: o browser só descarrega as que o tema do convite usa.
 * Para juntar uma fonte ao catálogo: acrescentá-la a font-families.ts e declará-la aqui.
 */
// O next/font exige opções literais em cada chamada (não aceita objetos partilhados).
const cormorantGaramond = Cormorant_Garamond({
  variable: '--ff-cormorant-garamond',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const cormorant = Cormorant({
  variable: '--ff-cormorant',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const playfair = Playfair_Display({
  variable: '--ff-playfair',
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const bodoni = Bodoni_Moda({
  variable: '--ff-bodoni',
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const fraunces = Fraunces({
  variable: '--ff-fraunces',
  style: ['normal', 'italic'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const italiana = Italiana({
  variable: '--ff-italiana',
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
  preload: false,
})
const quicksand = Quicksand({
  variable: '--ff-quicksand',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const inter = Inter({
  variable: '--ff-inter',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const lato = Lato({
  variable: '--ff-lato',
  weight: ['400', '700'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const nunitoSans = Nunito_Sans({
  variable: '--ff-nunito-sans',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const dmSans = DM_Sans({
  variable: '--ff-dm-sans',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const jost = Jost({
  variable: '--ff-jost',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const spaceGrotesk = Space_Grotesk({
  variable: '--ff-space-grotesk',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const libreBaskerville = Libre_Baskerville({
  variable: '--ff-libre-baskerville',
  weight: ['400', '700'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})
const nunito = Nunito({
  variable: '--ff-nunito',
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
  preload: false,
})

/** Família → [fonte next/font, nome da variável CSS que ela define]. */
const FONTS = {
  'Cormorant Garamond': [cormorantGaramond, '--ff-cormorant-garamond'],
  Cormorant: [cormorant, '--ff-cormorant'],
  'Playfair Display': [playfair, '--ff-playfair'],
  'Bodoni Moda': [bodoni, '--ff-bodoni'],
  Fraunces: [fraunces, '--ff-fraunces'],
  Italiana: [italiana, '--ff-italiana'],
  Quicksand: [quicksand, '--ff-quicksand'],
  Inter: [inter, '--ff-inter'],
  Lato: [lato, '--ff-lato'],
  'Nunito Sans': [nunitoSans, '--ff-nunito-sans'],
  'DM Sans': [dmSans, '--ff-dm-sans'],
  Jost: [jost, '--ff-jost'],
  Nunito: [nunito, '--ff-nunito'],
  'Space Grotesk': [spaceGrotesk, '--ff-space-grotesk'],
  'Libre Baskerville': [libreBaskerville, '--ff-libre-baskerville'],
} as const satisfies Record<ThemeFontFamily, readonly [{ variable: string }, string]>

type Family = keyof typeof FONTS

function isFamily(name: string): name is Family {
  return Object.hasOwn(FONTS, name)
}

/** Nome da variável CSS (ex.: `--ff-inter`) de uma família do catálogo. */
export function fontVariable(family: string) {
  return isFamily(family) ? FONTS[family][1] : undefined
}

/** Classes (next/font) que definem as variáveis das famílias pedidas. */
export function fontClassNames(families: string[]) {
  return [...new Set(families)]
    .filter(isFamily)
    .map((f) => FONTS[f][0].variable)
    .join(' ')
}
