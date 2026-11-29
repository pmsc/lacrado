import { getTranslations } from 'next-intl/server'

import { inviteBaseUrl } from '@/lib/invite-url'
import { pickLocalized } from '@/lib/i18n/localized'

import { getPublicCatalog } from './catalog'

/** Convites de demonstração (migration *_demo_events.sql) e o tema de cada um. */
export const DEMOS = [
  { slug: 'demo-casamento', type: 'casamento', theme: 'lacrado-classico', names: 'Inês & Duarte' },
  {
    slug: 'demo-casamento-romantico',
    type: 'casamento',
    theme: 'casamento-romantico',
    names: 'Inês & Duarte',
  },
  {
    slug: 'demo-casamento-minimal',
    type: 'casamento',
    theme: 'casamento-minimal',
    names: 'Inês & Duarte',
  },
  {
    slug: 'demo-casamento-boho',
    type: 'casamento',
    theme: 'casamento-boho',
    names: 'Inês & Duarte',
  },
  {
    slug: 'demo-aniversario',
    type: 'aniversario',
    theme: 'aniversario-festivo',
    names: 'Marta · 40',
  },
  {
    slug: 'demo-aniversario-noturno',
    type: 'aniversario',
    theme: 'aniversario-noturno',
    names: 'Marta · 40',
  },
  {
    slug: 'demo-aniversario-pastel',
    type: 'aniversario',
    theme: 'aniversario-pastel',
    names: 'Marta · 40',
  },
] as const

/** Alterna os tipos (casamento, aniversário, casamento…) para a amostra da página inicial. */
function interleaved() {
  const byType = Map.groupBy(DEMOS, (d) => d.type)
  const lists = [...byType.values()]
  const out: (typeof DEMOS)[number][] = []
  for (let i = 0; out.length < DEMOS.length; i++)
    for (const list of lists) if (list[i]) out.push(list[i]!)
  return out
}

const UNIVERSAL_NAME = { pt: 'Lacrado clássico', en: 'Lacrado classic' }

export async function DemoGrid({ locale, limit }: { locale: string; limit?: number }) {
  const [t, { themeGroups, eventTypes }] = await Promise.all([
    getTranslations('site.home'),
    getPublicCatalog(),
  ])
  const themes = new Map(themeGroups.flatMap((g) => g.themes.map((th) => [th.slug, th] as const)))
  const types = new Map(eventTypes.map((ty) => [ty.slug, ty.name]))
  const demos = limit ? interleaved().slice(0, limit) : DEMOS
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {demos.map((demo) => {
        const theme = themes.get(demo.theme)
        const c = theme?.tokens.colors
        const themeName = theme
          ? pickLocalized(theme.name, locale)
          : pickLocalized(UNIVERSAL_NAME, locale)
        return (
          <li key={demo.slug}>
            <a
              href={inviteBaseUrl(demo.slug)}
              target="_blank"
              rel="noopener"
              className="group block overflow-hidden rounded-xl border shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              data-testid="demo-card"
            >
              <div
                className="grid aspect-[4/3] place-items-center p-5 text-center"
                style={c ? { background: c.background, color: c.text } : undefined}
              >
                <span
                  className="text-3xl leading-tight"
                  style={
                    theme
                      ? {
                          fontFamily: `var(--font-brand-serif), ${theme.tokens.fonts.heading}, serif`,
                        }
                      : undefined
                  }
                >
                  {demo.names}
                </span>
                {c ? (
                  <span aria-hidden="true" className="flex gap-1.5">
                    {[c.primary, c.accent, c.text].map((color, i) => (
                      <span key={i} className="size-3 rounded-full" style={{ background: color }} />
                    ))}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-2 bg-card px-4 py-3 text-sm">
                <span>
                  <span className="block font-medium">
                    {pickLocalized(types.get(demo.type) ?? {}, locale)}
                  </span>
                  <span className="text-muted-foreground">{themeName}</span>
                </span>
                <span className="text-primary group-hover:underline">{t('demoOpen')} ↗</span>
              </div>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
