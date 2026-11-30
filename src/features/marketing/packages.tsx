import { getTranslations } from 'next-intl/server'

import { Button } from '@/components/ui/button'
import { Link } from '@/i18n/navigation'
import { pickLocalized } from '@/lib/i18n/localized'

import type { PublicPackage } from './catalog'

const HIGHLIGHTS: Record<string, (keyof PublicPackage['features'])[]> = {
  essencial: ['excel_export', 'calendar'],
  premium: ['custom_rsvp', 'admin_edit', 'pdf_export', 'email_notifications', 'countdown'],
  exclusivo: [
    'multiple_forms',
    'multiple_hosts',
    'daily_digest',
    'seal_animation',
    'custom_domain',
  ],
}

/** Cartões dos pacotes (dados da BD; preço = price_label PLACEHOLDER até haver preço). */
export async function PackageCards({
  packages,
  locale,
  headingLevel = 3,
}: {
  packages: PublicPackage[]
  locale: string
  /** Nível dos títulos dos cartões (2 quando os cartões vêm logo a seguir ao h1). */
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  const t = await getTranslations('site.packages')
  return (
    <ul className="grid gap-5 lg:grid-cols-3">
      {packages.map((pkg) => {
        const popular = pkg.slug === 'premium'
        return (
          <li
            key={pkg.slug}
            className={`relative flex flex-col gap-4 rounded-2xl border bg-card p-6 ${popular ? 'border-primary shadow-lg ring-1 ring-primary' : ''}`}
            data-testid="package-card"
          >
            {popular ? (
              <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                {t('popular')}
              </span>
            ) : null}
            <Heading className="font-serif text-3xl font-semibold">
              {pickLocalized(pkg.name, locale)}
            </Heading>
            <p className="text-muted-foreground">{pickLocalized(pkg.description, locale)}</p>
            <p
              className="rounded-md border border-dashed px-3 py-2 text-sm font-medium"
              data-testid="package-price"
            >
              {pkg.priceCents !== null
                ? new Intl.NumberFormat(locale === 'pt' ? 'pt-PT' : 'en-GB', {
                    style: 'currency',
                    currency: 'EUR',
                  }).format(pkg.priceCents / 100)
                : pickLocalized(pkg.priceLabel, locale)}
            </p>
            <ul className="grid gap-2 text-sm">
              <li>✓ {t('online', { months: pkg.onlineMonths })}</li>
              <li>
                ✓{' '}
                {pkg.revisionRounds === null
                  ? t('revisionsUnlimited')
                  : t('revisions', { count: pkg.revisionRounds })}
              </li>
              {(HIGHLIGHTS[pkg.slug] ?? []).map((key) => (
                <li key={key}>✓ {t(`rows.${key}` as 'rows.excel_export')}</li>
              ))}
            </ul>
            <Button
              asChild
              variant={popular ? 'default' : 'outline'}
              className="mt-auto rounded-full"
            >
              <Link href={{ pathname: '/contacto', query: { pacote: pkg.slug } }}>
                {t('choose')}
              </Link>
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
