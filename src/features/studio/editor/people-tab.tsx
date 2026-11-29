'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

import { AccessLinkBox } from '../access-link'
import {
  addMember,
  inviteClient,
  newAccessLink,
  removeMember,
  type AccessResult,
} from '../clients-actions'
import type { EditorEvent } from '../data'
import { STUDIO_INPUT } from '../field-editor'

export type MemberRow = {
  userId: string
  email: string
  name: string | null
  role: 'host' | 'viewer'
}
export type ClientOption = { id: string; email: string; name: string | null }

/** Quem gere as respostas deste convite (anfitriões e leitores) e convite de clientes. */
export function PeopleTab({
  event,
  members,
  clients,
}: {
  event: EditorEvent
  members: MemberRow[]
  clients: ClientOption[]
}) {
  const t = useTranslations('studio.clients')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<'host' | 'viewer'>('host')
  const [existing, setExisting] = useState('')
  const [result, setResult] = useState<AccessResult | { ok: false; error: string } | null>(null)
  const [pending, setPending] = useState(false)
  const hostLimit = !event.features.multiple_hosts && members.some((m) => m.role === 'host')
  const others = clients.filter((c) => !members.some((m) => m.userId === c.id))
  const error =
    result && !result.ok
      ? result.error === 'multipleHosts'
        ? t('multipleHostsNotInPackage')
        : t('error')
      : null

  async function run(
    fn: () => Promise<AccessResult | { ok: true } | { ok: false; error: string }>,
  ) {
    setPending(true)
    try {
      const r = await fn()
      setResult('link' in r ? r : r.ok ? null : r)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h3 className="text-sm font-semibold">{t('members')}</h3>
        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('empty')}</p>
        ) : null}
        <ul className="grid gap-2">
          {members.map((m) => (
            <li
              key={m.userId}
              className="flex flex-wrap items-center gap-2 rounded-md border bg-card p-3 text-sm"
              data-testid="studio-member"
            >
              <span className="font-medium">{m.name ?? m.email}</span>
              <span className="text-muted-foreground">{m.email}</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                {t(`roles.${m.role}`)}
              </span>
              <span className="ml-auto flex gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => newAccessLink(m.userId, event.id))}
                >
                  {t('newLink')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={pending}
                  onClick={() => run(() => removeMember(event.id, m.userId))}
                >
                  {t('removeMember')}
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {result && result.ok && 'link' in result ? (
        <AccessLinkBox link={result.link} emailed={result.emailed} />
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      <section className="grid gap-3 rounded-lg border p-4">
        <h3 className="text-sm font-semibold">{t('invite')}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium">
            {t('email')}
            <input
              type="email"
              className={STUDIO_INPUT}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('name')}
            <input
              className={STUDIO_INPUT}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            {t('role')}
            <select
              className={STUDIO_INPUT}
              value={role}
              onChange={(e) => setRole(e.target.value as 'host' | 'viewer')}
            >
              <option value="host" disabled={hostLimit}>
                {t('roles.host')}
              </option>
              <option value="viewer">{t('roles.viewer')}</option>
            </select>
          </label>
        </div>
        {hostLimit ? (
          <p className="text-xs text-muted-foreground">{t('multipleHostsNotInPackage')}</p>
        ) : null}
        <Button
          type="button"
          className="justify-self-start"
          disabled={pending || !email}
          onClick={() =>
            run(() =>
              inviteClient({
                email,
                name: name || undefined,
                eventId: event.id,
                role: hostLimit ? 'viewer' : role,
              }),
            )
          }
        >
          {t('sendInvite')}
        </Button>
        {others.length ? (
          <div className="flex flex-wrap items-end gap-2 border-t pt-3">
            <label className="grid gap-1 text-sm font-medium">
              {t('selectClient')}
              <select
                className={STUDIO_INPUT}
                value={existing}
                onChange={(e) => setExisting(e.target.value)}
              >
                <option value="">—</option>
                {others.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name ? `${c.name} · ${c.email}` : c.email}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant="outline"
              disabled={pending || !existing}
              onClick={() => run(() => addMember(event.id, existing, hostLimit ? 'viewer' : role))}
            >
              {t('addMember')}
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
