import { getTranslations } from 'next-intl/server'

import type { DailyViews, GuestRow } from './data'

/** Visitas por dia (barras simples, sem bibliotecas) e indicadores do convite. */
export async function AnalyticsCard({
  series,
  total,
  guests,
  showGuests,
}: {
  series: DailyViews[]
  total: number
  guests: GuestRow[]
  showGuests: boolean
}) {
  const t = await getTranslations('admin.analytics')
  const last30 = series.reduce((sum, d) => sum + d.views, 0)
  const max = Math.max(1, ...series.map((d) => d.views))
  const opened = guests.filter((g) => g.openedAt).length
  const answered = guests.filter((g) => g.status !== 'pending').length
  const tiles = [
    { id: 'views-total', label: t('total'), value: total },
    { id: 'views-30', label: t('last30'), value: last30 },
    ...(showGuests && guests.length
      ? [
          { id: 'opened', label: t('opened'), value: `${opened}/${guests.length}` },
          {
            id: 'response-rate',
            label: t('responseRate'),
            value: `${Math.round((answered / guests.length) * 100)}%`,
          },
        ]
      : []),
  ]
  const fmt = (day: string) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })
  return (
    <div className="grid gap-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.id} className="rounded-lg border bg-background p-4">
            <dt className="text-sm text-muted-foreground">{tile.label}</dt>
            <dd
              className="mt-1 font-serif text-3xl font-semibold tabular-nums"
              data-testid={`stat-${tile.id}`}
            >
              {tile.value}
            </dd>
          </div>
        ))}
      </dl>
      <figure className="grid gap-2">
        <div
          role="img"
          aria-label={`${t('chartLabel')}: ${last30}`}
          className="flex h-28 items-end gap-[3px] border-b"
        >
          {series.map((d) => (
            <div
              key={d.day}
              title={`${fmt(d.day)}: ${d.views}`}
              className="flex-1 rounded-t-sm bg-primary/80"
              style={{ height: `${d.views ? Math.max(4, (d.views / max) * 100) : 0}%` }}
            />
          ))}
        </div>
        <figcaption className="flex justify-between text-xs text-muted-foreground">
          <span>{fmt(series[0]!.day)}</span>
          <span>{t('note')}</span>
          <span>{fmt(series.at(-1)!.day)}</span>
        </figcaption>
      </figure>
    </div>
  )
}
