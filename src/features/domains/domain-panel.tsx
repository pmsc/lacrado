'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { STUDIO_INPUT } from '@/features/studio/field-editor'

import {
  addDomain,
  checkDomainNow,
  removeDomain,
  saveRegistration,
  setDomainActive,
  type DomainActionResult,
} from './actions'
import type { StudioDomain } from './data'

const STATUS_STYLE: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-900',
  verifying: 'bg-amber-100 text-amber-900',
  pending: 'bg-muted text-foreground',
  error: 'bg-red-100 text-red-900',
  removed: 'bg-muted text-muted-foreground',
}

export function DomainStatusBadge({ status }: { status: string }) {
  const t = useTranslations('studio.domains')
  return (
    <span
      data-testid="domain-status"
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status] ?? ''}`}
    >
      {t(`statuses.${status}` as never)}
    </span>
  )
}

function useActionMessage() {
  const t = useTranslations('studio.domains')
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const show = (result: DomainActionResult, okText?: string) => {
    if (result.ok) setMessage(okText ? { text: okText, error: false } : null)
    else
      setMessage({
        text: `${t(`errors.${result.error}`)}${result.detail ? `: ${result.detail}` : ''}`,
        error: true,
      })
  }
  return { message, show }
}

/** Separador "Domínio" do editor do convite. */
export function DomainPanel({
  eventId,
  domains,
  vercelConfigured,
  included,
}: {
  eventId: string
  domains: StudioDomain[]
  vercelConfigured: boolean
  included: boolean
}) {
  const t = useTranslations('studio.domains')
  const [value, setValue] = useState('')
  const [pending, start] = useTransition()
  const { message, show } = useActionMessage()
  const primaries = domains.filter((d) => !d.redirectToPrimary)
  const companions = domains.filter((d) => d.redirectToPrimary)

  return (
    <div className="grid gap-6">
      <p className="text-sm text-muted-foreground">{t('tabHelp')}</p>
      {!included ? (
        <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm">
          {t('notIncluded')}
        </p>
      ) : null}
      {!vercelConfigured ? (
        <p className="rounded-md border border-dashed p-3 text-sm" data-testid="vercel-off">
          {t('vercelOff')}
        </p>
      ) : null}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          start(async () => {
            const result = await addDomain(eventId, value)
            show(result)
            if (result.ok) setValue('')
          })
        }}
      >
        <label className="grid min-w-64 flex-1 gap-1 text-sm font-medium">
          {t('domainLabel')}
          <input
            className={STUDIO_INPUT}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t('domainPlaceholder')}
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </label>
        <Button type="submit" disabled={pending || !value.trim()}>
          {pending ? t('adding') : t('add')}
        </Button>
      </form>
      {message ? (
        <p
          role={message.error ? 'alert' : 'status'}
          className={`text-sm ${message.error ? 'font-medium text-destructive' : ''}`}
        >
          {message.text}
        </p>
      ) : null}

      {primaries.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('empty')}</p>
      ) : null}
      {primaries.map((d) => (
        <DomainCard
          key={d.id}
          domain={d}
          companions={companions.filter((c) => c.domain === `www.${d.domain}`)}
          vercelConfigured={vercelConfigured}
        />
      ))}
    </div>
  )
}

function DomainCard({
  domain: d,
  companions,
  vercelConfigured,
}: {
  domain: StudioDomain
  companions: StudioDomain[]
  vercelConfigured: boolean
}) {
  const t = useTranslations('studio.domains')
  const [pending, start] = useTransition()
  const { message, show } = useActionMessage()
  const records = [...d.records, ...companions.flatMap((c) => c.records)]

  return (
    <section
      data-testid="domain-card"
      aria-label={d.domain}
      className="grid gap-4 rounded-xl border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <p className="font-mono text-lg font-semibold">{d.domain}</p>
          {companions.map((c) => (
            <p key={c.id} className="text-xs text-muted-foreground">
              {c.domain} · {t('redirectsTo', { domain: d.domain })} ·{' '}
              <DomainStatusBadge status={c.status} />
            </p>
          ))}
        </div>
        <DomainStatusBadge status={d.status} />
      </div>
      {d.error ? (
        <p className="text-sm text-destructive">
          {d.error.code}: {d.error.message}
        </p>
      ) : null}

      {d.status !== 'active' ? (
        <div className="grid gap-2">
          <h3 className="text-sm font-semibold">{t('dnsTitle')}</h3>
          <p className="text-xs text-muted-foreground">{t('dnsHelp')}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="py-1 pr-4 font-medium">{t('dnsType')}</th>
                  <th className="py-1 pr-4 font-medium">{t('dnsName')}</th>
                  <th className="py-1 pr-4 font-medium">{t('dnsValue')}</th>
                  <th className="py-1 font-medium" />
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr
                    key={`${r.type}-${r.name}-${r.value}`}
                    data-testid="dns-record"
                    className="border-t"
                  >
                    <td className="py-1.5 pr-4 font-mono">{r.type}</td>
                    <td className="py-1.5 pr-4 font-mono">{r.name}</td>
                    <td className="py-1.5 pr-4 font-mono break-all">{r.value}</td>
                    <td className="py-1.5 text-xs text-muted-foreground">
                      {t(`dnsPurpose.${r.purpose}`)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {vercelConfigured ? (
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => start(async () => show(await checkDomainNow(d.id)))}
          >
            {pending ? t('checking') : t('check')}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            variant={d.status === 'active' ? 'outline' : 'default'}
            disabled={pending}
            onClick={() =>
              start(async () => {
                for (const row of [d, ...companions])
                  show(await setDomainActive(row.id, d.status !== 'active'))
              })
            }
          >
            {d.status === 'active' ? t('markPending') : t('markActive')}
          </Button>
        )}
        {d.status === 'active' ? (
          <Button asChild size="sm" variant="outline">
            <a href={`https://${d.domain}`} target="_blank" rel="noopener">
              {t('open')} ↗
            </a>
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(t('removeConfirm', { domain: d.domain }))) return
            start(async () => show(await removeDomain(d.id)))
          }}
        >
          {t('remove')}
        </Button>
        {d.lastCheckedAt ? (
          <span className="text-xs text-muted-foreground">
            {t('lastChecked', {
              date: new Date(d.lastCheckedAt).toLocaleString('pt-PT', {
                dateStyle: 'short',
                timeStyle: 'short',
              }),
            })}
          </span>
        ) : null}
      </div>
      {message ? (
        <p
          role={message.error ? 'alert' : 'status'}
          className={`text-sm ${message.error ? 'font-medium text-destructive' : ''}`}
        >
          {message.text}
        </p>
      ) : null}

      <RegistrationForm domain={d} />
    </section>
  )
}

const euros = (cents: number | null) => (cents == null ? '' : (cents / 100).toFixed(2))
const cents = (value: FormDataEntryValue | null) => {
  const s = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (!s) return null
  const n = Math.round(Number(s) * 100)
  return Number.isFinite(n) && n >= 0 ? n : null
}

function RegistrationForm({ domain: d }: { domain: StudioDomain }) {
  const t = useTranslations('studio.domains')
  const [pending, start] = useTransition()
  const { message, show } = useActionMessage()
  const r = d.registration
  // Aberto por defeito enquanto não há dados; depois fica como o owner o deixou.
  const [open, setOpen] = useState(!r)
  return (
    <details
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      className="rounded-lg border p-4"
    >
      <summary className="cursor-pointer text-sm font-semibold">{t('registration')}</summary>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          start(async () =>
            show(
              await saveRegistration({
                domain: d.domain,
                registrar: String(f.get('registrar') ?? ''),
                purchasedAt: String(f.get('purchasedAt') ?? ''),
                renewsAt: String(f.get('renewsAt') ?? ''),
                includedUntil: String(f.get('includedUntil') ?? ''),
                costCents: cents(f.get('cost')),
                priceCents: cents(f.get('price')),
                autoRenew: f.get('autoRenew') === 'on',
                notes: String(f.get('notes') ?? ''),
              }),
              t('saved'),
            ),
          )
        }}
      >
        <label className="grid gap-1 text-sm font-medium">
          {t('registrar')}
          <input
            name="registrar"
            required
            defaultValue={r?.registrar ?? ''}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('purchasedAt')}
          <input
            name="purchasedAt"
            type="date"
            defaultValue={r?.purchasedAt ?? ''}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('renewsAt')}
          <input
            name="renewsAt"
            type="date"
            defaultValue={r?.renewsAt ?? ''}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('includedUntil')}
          <input
            name="includedUntil"
            type="date"
            defaultValue={r?.includedUntil ?? ''}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('cost')}
          <input
            name="cost"
            inputMode="decimal"
            defaultValue={euros(r?.costCents ?? null)}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('price')}
          <input
            name="price"
            inputMode="decimal"
            defaultValue={euros(r?.priceCents ?? null)}
            className={STUDIO_INPUT}
          />
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            name="autoRenew"
            type="checkbox"
            defaultChecked={r?.autoRenew ?? false}
            className="size-4"
          />
          {t('autoRenew')}
        </label>
        <label className="grid gap-1 text-sm font-medium sm:col-span-2">
          {t('notes')}
          <textarea name="notes" rows={2} defaultValue={r?.notes ?? ''} className={STUDIO_INPUT} />
        </label>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" size="sm" disabled={pending}>
            {t('save')}
          </Button>
          {message ? (
            <span
              role={message.error ? 'alert' : 'status'}
              className={`text-sm ${message.error ? 'text-destructive' : ''}`}
            >
              {message.text}
            </span>
          ) : null}
        </div>
      </form>
    </details>
  )
}
