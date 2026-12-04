import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

import { SignOutButton } from '@/components/auth/sign-out-button'
import { Wordmark } from '@/components/brand/seal'
import { Button } from '@/components/ui/button'

/** Cabeçalho do Studio (marca + navegação). */
export async function StudioNav() {
  const t = await getTranslations('studio.nav')
  const links = [
    { href: '/studio', label: t('events') },
    { href: '/studio/clientes', label: t('clients') },
    { href: '/studio/tipos', label: t('types') },
    { href: '/studio/temas', label: t('themes') },
    { href: '/studio/dominios', label: t('domains') },
    { href: '/studio/pedidos', label: t('leads') },
  ]
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/studio" aria-label="RSVP Studio — painel">
          <Wordmark size={32} />
        </Link>
        <nav aria-label="Studio" className="flex flex-wrap items-center gap-1 text-sm">
          {links.map((l) => (
            <Button key={l.href} asChild variant="ghost" size="sm">
              <Link href={l.href}>{l.label}</Link>
            </Button>
          ))}
          <Button asChild size="sm" className="ml-2">
            <Link href="/studio/convites/novo">{t('new')}</Link>
          </Button>
          <SignOutButton next="/studio" />
        </nav>
      </div>
    </header>
  )
}
