'use client'

import { useTranslations } from 'next-intl'
import { useTransition } from 'react'

import { setLeadStatus } from './leads-actions'
import { STUDIO_INPUT } from './field-editor'

export type LeadRow = {
  id: string
  createdAt: string
  name: string
  email: string
  phone: string | null
  eventType: string | null
  eventDate: string | null
  packageName: string | null
  message: string | null
  status: string
}

const STATUSES = ['new', 'contacted', 'won', 'lost', 'spam'] as const

/** Lista de pedidos de proposta (site) com o estado editável. */
export function LeadsList({ leads }: { leads: LeadRow[] }) {
  const t = useTranslations('studio.leads')
  const [pending, start] = useTransition()
  if (leads.length === 0) return <p className="text-muted-foreground">{t('empty')}</p>
  return (
    <ul className="grid gap-4" aria-busy={pending}>
      {leads.map((lead) => (
        <li key={lead.id} data-testid="lead-row" className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-lg font-semibold">{lead.name}</p>
              <p className="text-sm text-muted-foreground">
                {t('date')}:{' '}
                {new Date(lead.createdAt).toLocaleString('pt-PT', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
            <label className="grid gap-1 text-xs font-medium">
              {t('status')}
              <select
                className={STUDIO_INPUT}
                defaultValue={lead.status}
                onChange={(e) => {
                  const value = e.target.value
                  start(async () => {
                    await setLeadStatus(lead.id, value)
                  })
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`statuses.${s}`)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-muted-foreground">{t('contact')}</dt>
            <dd>
              {lead.email}
              {lead.phone ? ` · ${lead.phone}` : ''}
            </dd>
            {lead.eventType || lead.eventDate ? (
              <>
                <dt className="text-muted-foreground">{t('event')}</dt>
                <dd>{[lead.eventType, lead.eventDate].filter(Boolean).join(' · ')}</dd>
              </>
            ) : null}
            {lead.packageName ? (
              <>
                <dt className="text-muted-foreground">{t('package')}</dt>
                <dd data-testid="lead-package">{lead.packageName}</dd>
              </>
            ) : null}
          </dl>
          {lead.message ? <p className="mt-3 text-sm whitespace-pre-line">{lead.message}</p> : null}
          <a
            href={`mailto:${lead.email}`}
            className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
          >
            {t('reply')}
          </a>
        </li>
      ))}
    </ul>
  )
}
