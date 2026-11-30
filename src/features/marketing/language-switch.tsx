'use client'

import { useLocale, useTranslations } from 'next-intl'

import { Link, usePathname } from '@/i18n/navigation'

/** Troca PT ↔ EN mantendo a página atual. */
export function LanguageSwitch() {
  const t = useTranslations('site.nav')
  const locale = useLocale()
  const pathname = usePathname()
  const other = locale === 'pt' ? 'en' : 'pt'
  return (
    <Link
      href={pathname}
      locale={other}
      hrefLang={other}
      className="text-sm underline-offset-4 hover:underline"
    >
      {t('switchTo')}
    </Link>
  )
}
