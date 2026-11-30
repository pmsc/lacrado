'use client'

import { useTranslations } from 'next-intl'
import { useMemo, useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'

import { deleteGuest, importGuests, saveGuest, type GuestActionResult } from './actions'
import type { GuestRow, GuestStatus } from './data'

const INPUT =
  'w-full min-w-0 rounded-md border border-input bg-background px-2.5 py-1.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

const STATUS_STYLE: Record<GuestStatus, string> = {
  yes: 'bg-emerald-100 text-emerald-900',
  no: 'bg-muted text-foreground',
  pending: 'bg-amber-100 text-amber-900',
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })

/** Lista de convidados com links pessoais (área do anfitrião). */
export function GuestsPanel({
  slug,
  guests,
  groups,
  inviteUrl,
  canManage,
  features,
}: {
  slug: string
  guests: GuestRow[]
  groups: { id: string; name: string }[]
  inviteUrl: string
  canManage: boolean
  features: { openTracking: boolean; import: boolean; groups: boolean }
}) {
  const t = useTranslations('admin.guests')
  const [filter, setFilter] = useState<GuestStatus | 'all'>('all')
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)

  const counts = useMemo(
    () => ({
      total: guests.length,
      yes: guests.filter((g) => g.status === 'yes').length,
      no: guests.filter((g) => g.status === 'no').length,
      pending: guests.filter((g) => g.status === 'pending').length,
    }),
    [guests],
  )
  const shown = filter === 'all' ? guests : guests.filter((g) => g.status === filter)
  const linkFor = (g: GuestRow) => `${inviteUrl.replace(/\/$/, '')}/?g=${g.token}`

  function report(result: GuestActionResult, okText?: string) {
    if (result.ok) setMessage(okText ? { text: okText, error: false } : null)
    else setMessage({ text: t(`errors.${result.error}`), error: true })
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      <p className="text-sm font-medium" data-testid="guests-summary">
        {t('summary', counts)}
      </p>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="grid gap-1 text-xs font-medium">
          {t('filter')}
          <select
            className={INPUT}
            value={filter}
            onChange={(e) => setFilter(e.target.value as GuestStatus | 'all')}
          >
            <option value="all">{t('filterAll')}</option>
            {(['pending', 'yes', 'no'] as const).map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </select>
        </label>
        {canManage ? (
          <Button
            type="button"
            size="sm"
            onClick={() => setEditing('new')}
            disabled={editing === 'new'}
          >
            {t('add')}
          </Button>
        ) : null}
      </div>

      {message ? (
        <p
          role={message.error ? 'alert' : 'status'}
          className={`text-sm ${message.error ? 'text-destructive' : ''}`}
        >
          {message.text}
        </p>
      ) : null}

      {editing === 'new' ? (
        <GuestForm
          groups={features.groups ? groups : null}
          onCancel={() => setEditing(null)}
          onSave={(input) =>
            start(async () => {
              const r = await saveGuest(slug, input)
              report(r)
              if (r.ok) setEditing(null)
            })
          }
          pending={pending}
        />
      ) : null}

      {guests.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-medium">{t('name')}</th>
                {features.groups ? <th className="py-2 pr-3 font-medium">{t('group')}</th> : null}
                <th className="py-2 pr-3 font-medium">{t('status')}</th>
                {features.openTracking ? (
                  <th className="py-2 pr-3 font-medium">{t('opened')}</th>
                ) : null}
                <th className="py-2 font-medium">{t('link')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((g) =>
                editing === g.id ? (
                  <tr key={g.id} className="border-t">
                    <td colSpan={5} className="py-2">
                      <GuestForm
                        guest={g}
                        groups={features.groups ? groups : null}
                        onCancel={() => setEditing(null)}
                        onSave={(input) =>
                          start(async () => {
                            const r = await saveGuest(slug, input, g.id)
                            report(r)
                            if (r.ok) setEditing(null)
                          })
                        }
                        pending={pending}
                      />
                    </td>
                  </tr>
                ) : (
                  <tr key={g.id} className="border-t align-top" data-testid="guest-row">
                    <td className="py-2 pr-3">
                      <p className="font-medium">{g.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          g.email,
                          g.phone,
                          g.maxParty > 1 ? `${g.maxParty} ${t('maxParty').toLowerCase()}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {g.remindedAt ? (
                        <p className="text-xs text-muted-foreground">
                          {t('remindedAt', { date: fmt(g.remindedAt) })}
                        </p>
                      ) : null}
                    </td>
                    {features.groups ? <td className="py-2 pr-3">{g.groupName ?? '—'}</td> : null}
                    <td className="py-2 pr-3">
                      <span
                        data-testid="guest-status"
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[g.status]}`}
                      >
                        {t(`statuses.${g.status}`)}
                        {g.status === 'yes' && g.partySize && g.partySize > 1
                          ? ` · ${g.partySize}`
                          : ''}
                      </span>
                    </td>
                    {features.openTracking ? (
                      <td className="py-2 pr-3 text-xs" data-testid="guest-opened">
                        {g.openedAt
                          ? t('openedAt', { date: fmt(g.openedAt), count: g.openCount })
                          : t('neverOpened')}
                      </td>
                    ) : null}
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          data-link={linkFor(g)}
                          onClick={async () => {
                            await navigator.clipboard.writeText(linkFor(g)).catch(() => {})
                            setCopied(g.id)
                          }}
                        >
                          {copied === g.id ? t('copied') : t('copy')}
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <a
                            href={`https://wa.me/${(g.phone ?? '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                              t('whatsappText', {
                                name: g.name.split(' ')[0] ?? g.name,
                                url: linkFor(g),
                              }),
                            )}`}
                            target="_blank"
                            rel="noopener"
                          >
                            {t('whatsapp')}
                          </a>
                        </Button>
                        {canManage ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditing(g.id)}
                            >
                              {t('edit')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={pending}
                              onClick={() => {
                                if (window.confirm(t('deleteConfirm', { name: g.name })))
                                  start(async () => report(await deleteGuest(slug, g.id)))
                              }}
                            >
                              {t('delete')}
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}

      {canManage && features.import ? (
        <ImportBox slug={slug} />
      ) : canManage ? (
        <p className="text-xs text-muted-foreground">{t('importUpgrade')}</p>
      ) : null}
    </div>
  )
}

function GuestForm({
  guest,
  groups,
  onSave,
  onCancel,
  pending,
}: {
  guest?: GuestRow
  groups: { id: string; name: string }[] | null
  onSave: (input: {
    name: string
    email: string
    phone: string
    maxParty: number
    group: string
  }) => void
  onCancel: () => void
  pending: boolean
}) {
  const t = useTranslations('admin.guests')
  return (
    <form
      className="grid gap-3 rounded-lg border bg-background p-3 sm:grid-cols-5"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        onSave({
          name: String(f.get('name') ?? ''),
          email: String(f.get('email') ?? ''),
          phone: String(f.get('phone') ?? ''),
          maxParty: Number(f.get('maxParty') ?? 1),
          group: String(f.get('group') ?? ''),
        })
      }}
    >
      <label className="grid gap-1 text-xs font-medium sm:col-span-2">
        {t('name')}
        <input name="name" required maxLength={120} defaultValue={guest?.name} className={INPUT} />
      </label>
      <label className="grid gap-1 text-xs font-medium sm:col-span-2">
        {t('email')}
        <input name="email" type="email" defaultValue={guest?.email ?? ''} className={INPUT} />
      </label>
      <label className="grid gap-1 text-xs font-medium">
        {t('maxParty')}
        <input
          name="maxParty"
          type="number"
          min={1}
          max={50}
          defaultValue={guest?.maxParty ?? 1}
          className={INPUT}
        />
      </label>
      <label className="grid gap-1 text-xs font-medium sm:col-span-2">
        {t('phone')}
        <input name="phone" type="tel" defaultValue={guest?.phone ?? ''} className={INPUT} />
      </label>
      {groups ? (
        <label className="grid gap-1 text-xs font-medium sm:col-span-2">
          {t('group')}
          <input
            name="group"
            list="grupos-convidados"
            defaultValue={guest?.groupName ?? ''}
            className={INPUT}
          />
          <datalist id="grupos-convidados">
            {groups.map((g) => (
              <option key={g.id} value={g.name} />
            ))}
          </datalist>
        </label>
      ) : null}
      <div className="flex items-end gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {t('save')}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  )
}

function ImportBox({ slug }: { slug: string }) {
  const t = useTranslations('admin.guests')
  const [text, setText] = useState('')
  const [pending, start] = useTransition()
  const [result, setResult] = useState<string | null>(null)
  return (
    <details className="rounded-lg border p-4">
      <summary className="cursor-pointer text-sm font-semibold">{t('import')}</summary>
      <div className="mt-3 grid gap-3">
        <p className="text-xs text-muted-foreground">{t('importHelp')}</p>
        <label className="grid w-fit gap-1 text-sm font-medium">
          {t('importFile')}
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            className="text-sm"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (file) setText(await file.text())
            }}
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {t('importPaste')}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            className={`${INPUT} font-mono`}
            placeholder={'nome;email;grupo;pessoas\nAna Silva;ana@exemplo.pt;Família;2'}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            size="sm"
            disabled={pending || !text.trim()}
            onClick={() =>
              start(async () => {
                const r = await importGuests(slug, text)
                if (!r.ok) return setResult(t(`errors.${r.error}`))
                const skipped = r.skipped?.length
                  ? ` ${t('skipped', { lines: r.skipped.map((s) => s.line).join(', ') })}`
                  : ''
                setResult(`${t('imported', { count: r.imported ?? 0 })}${skipped}`)
                if (r.imported) setText('')
              })
            }
          >
            {t('importRun')}
          </Button>
          {result ? (
            <span role="status" className="text-sm" data-testid="import-result">
              {result}
            </span>
          ) : null}
        </div>
      </div>
    </details>
  )
}
