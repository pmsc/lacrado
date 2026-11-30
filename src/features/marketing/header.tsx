import { getTranslations } from 'next-intl/server'

import { Wordmark } from '@/components/brand/seal'
import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'

import { LanguageSwitch } from './language-switch'

const LINKS = [
  { href: '/como-funciona', key: 'how' },
  { href: '/temas', key: 'themes' },
  { href: '/pacotes', key: 'packages' },
] as const

/** Cabeçalho do site. O menu de telemóvel é um <details> (funciona sem JavaScript). */
export async function SiteHeader() {
  const t = await getTranslations('site.nav')
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/">
          <Wordmark size={34} />
          <span className="sr-only"> — {t('home')}</span>
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-6 text-[15px] md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="underline-offset-4 hover:underline">
              {t(l.key)}
            </Link>
          ))}
          <LanguageSwitch />
          <Button asChild className="rounded-full px-5">
            <Link href="/contacto">{t('cta')}</Link>
          </Button>
        </nav>
        <details className="relative md:hidden">
          <summary className="cursor-pointer list-none rounded-full border px-4 py-2 text-sm font-medium">
            {t('menu')}
          </summary>
          <nav
            aria-label="Principal"
            className="absolute right-0 mt-2 grid w-60 gap-1 rounded-lg border bg-card p-3 shadow-lg"
          >
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded px-2 py-2 hover:bg-muted">
                {t(l.key)}
              </Link>
            ))}
            <Link
              href="/contacto"
              className="rounded px-2 py-2 font-semibold text-primary hover:bg-muted"
            >
              {t('cta')}
            </Link>
            <div className="border-t px-2 pt-2">
              <LanguageSwitch />
            </div>
          </nav>
        </details>
      </div>
    </header>
  )
}
