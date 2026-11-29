'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

import { AccessLinkBox } from './access-link'
import { inviteClient, newAccessLink, type AccessResult } from './clients-actions'
import { STUDIO_INPUT } from './field-editor'

export type ClientRow = {
  id: string
  email: string
  name: string | null
  events: { id: string; title: string; role: 'host' | 'viewer' }[]
}

/** Lista de clientes, convite de clientes novos e links de acesso. */
export function ClientsPanel({ clients }: { clients: ClientRow[] }) {
  const t = useTranslations('studio.clients')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [result, setResult] = useState<AccessResult | null>(null)
  const [pending, setPending] = useState(false)

  async function run(fn: () => Promise<AccessResult>) {
    setPending(true)
    try {
      setResult(await fn())
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3 rounded-lg border bg-card p-4 sm:max-w-xl">
        <h2 className="text-sm font-semibold">{t('invite')}</h2>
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
        </div>
        <Button
          type="button"
          className="justify-self-start"
          disabled={pending || !email}
          onClick={() => run(() => inviteClient({ email, name: name || undefined }))}
        >
          {t('sendInvite')}
        </Button>
      </section>

      {result?.ok ? <AccessLinkBox link={result.link} emailed={result.emailed} /> : null}
      {result && !result.ok ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t('error')}
        </p>
      ) : null}

      {clients.length === 0 ? (
        <p className="text-muted-foreground">{t('empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="px-3 py-2">{t('name')}</th>
                <th className="px-3 py-2">{t('email')}</th>
                <th className="px-3 py-2">{t('events')}</th>
                <th className="px-3 py-2">
                  <span className="sr-only">{t('newLink')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} className="border-t align-top" data-testid="studio-client">
                  <td className="px-3 py-2 font-medium">{c.name ?? '—'}</td>
                  <td className="px-3 py-2">{c.email}</td>
                  <td className="px-3 py-2">
                    {c.events.length
                      ? c.events.map((e) => (
                          <div key={e.id}>
                            <Link href={`/studio/convites/${e.id}`} className="hover:underline">
                              {e.title}
                            </Link>{' '}
                            <span className="text-xs text-muted-foreground">
                              · {t(`roles.${e.role}`)}
                            </span>
                          </div>
                        ))
                      : t('none')}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => run(() => newAccessLink(c.id, c.events[0]?.id))}
                    >
                      {t('newLink')}
                    </Button>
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
