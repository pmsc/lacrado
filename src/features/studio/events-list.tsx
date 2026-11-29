'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { pickLocalized } from '@/lib/i18n/localized'

import { STUDIO_INPUT } from './field-editor'

type Row = {
  id: string
  slug: string
  title: string
  status: 'draft' | 'published' | 'closed' | 'archived'
  startsAt: string | null
  type: { slug: string; name: Record<string, string> } | null
  replies: number
}

const STATUS_STYLE: Record<Row['status'], string> = {
  draft: 'bg-muted text-muted-foreground',
  published: 'bg-primary text-primary-foreground',
  closed: 'bg-secondary text-secondary-foreground',
  archived: 'bg-muted text-muted-foreground line-through',
}

const dateFormat = new Intl.DateTimeFormat('pt-PT', {
  dateStyle: 'medium',
  timeZone: 'Europe/Lisbon',
})

export function EventsList({ events, inviteBase }: { events: Row[]; inviteBase: string }) {
  const t = useTranslations('studio')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | Row['status']>('all')
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return events.filter(
      (e) =>
        (status === 'all' || e.status === status) &&
        (!needle || `${e.title} ${e.slug}`.toLowerCase().includes(needle)),
    )
  }, [events, q, status])

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <label className="grid gap-1.5 text-sm font-medium">
          {t('list.search')}
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          {t('list.status')}
          <select
            className={STUDIO_INPUT}
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
          >
            <option value="all">{t('list.allStatuses')}</option>
            {(['draft', 'published', 'closed', 'archived'] as const).map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {events.length === 0 || shown.length === 0 ? (
        <p className="rounded-md border border-dashed p-8 text-center text-muted-foreground">
          {events.length === 0 ? t('list.empty') : t('list.noMatches')}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="px-3 py-2">{t('list.name')}</th>
                <th className="px-3 py-2">{t('list.type')}</th>
                <th className="px-3 py-2">{t('list.date')}</th>
                <th className="px-3 py-2">{t('list.status')}</th>
                <th className="px-3 py-2">
                  <span className="sr-only">{t('list.open')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id} className="border-t" data-testid="studio-event-row">
                  <td className="px-3 py-2">
                    <Link href={`/studio/convites/${e.id}`} className="font-medium hover:underline">
                      {e.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">
                      /c/{e.slug} · {t('list.replies', { count: e.replies })}
                    </div>
                  </td>
                  <td className="px-3 py-2">{e.type ? pickLocalized(e.type.name, 'pt') : '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {e.startsAt ? dateFormat.format(new Date(e.startsAt)) : t('list.noDate')}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[e.status]}`}
                    >
                      {t(`status.${e.status}`)}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    <Link href={`/studio/convites/${e.id}`} className="mr-3 hover:underline">
                      {t('list.open')}
                    </Link>
                    <a
                      href={`${inviteBase}/${e.slug}`}
                      target="_blank"
                      rel="noopener"
                      className="mr-3 hover:underline"
                    >
                      {t('list.view')}
                    </a>
                    <a
                      href={`${inviteBase}/${e.slug}/admin`}
                      target="_blank"
                      rel="noopener"
                      className="hover:underline"
                    >
                      {t('list.admin')}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
