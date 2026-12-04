import { getTranslations } from 'next-intl/server'

import { Seal } from '@/components/brand/seal'
import { Link } from '@/i18n/navigation'

export async function SiteFooter() {
  const t = await getTranslations('site')
  return (
    <footer className="mt-24 border-t bg-card">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <Seal size={36} />
            <span className="font-serif text-2xl font-semibold whitespace-nowrap text-primary">
              RSVP Studio
            </span>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">{t('footer.tagline')}</p>
        </div>
        <nav aria-label={t('nav.menu')} className="grid content-start gap-2 text-sm">
          <Link href="/como-funciona" className="hover:underline">
            {t('nav.how')}
          </Link>
          <Link href="/temas" className="hover:underline">
            {t('nav.themes')}
          </Link>
          <Link href="/pacotes" className="hover:underline">
            {t('nav.packages')}
          </Link>
          <Link href="/contacto" className="hover:underline">
            {t('nav.contact')}
          </Link>
        </nav>
        <nav aria-label={t('footer.legal')} className="grid content-start gap-2 text-sm">
          <Link href="/privacidade" className="hover:underline">
            {t('footer.privacy')}
          </Link>
          <Link href="/termos" className="hover:underline">
            {t('footer.terms')}
          </Link>
          <Link href="/cookies" className="hover:underline">
            {t('footer.cookies')}
          </Link>
          <p className="pt-2 text-xs text-muted-foreground">
            {t('footer.clients')}: {t('footer.clientsHelp')}
          </p>
        </nav>
      </div>
      <p className="border-t py-4 text-center text-xs text-muted-foreground">
        {t('footer.rights', { year: 2026 })}
      </p>
    </footer>
  )
}
