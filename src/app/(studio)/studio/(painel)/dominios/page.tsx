import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { DomainAlertsCard } from '@/features/domains/alerts-card'
import { listDomains } from '@/features/domains/data'
import { DomainStatusBadge } from '@/features/domains/domain-panel'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Domínios' }

export default function DomainsPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Domains />
        </Suspense>
      </main>
    </>
  )
}

const fmt = (d: string | null | undefined) =>
  d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('pt-PT') : '—'

async function Domains() {
  await connection()
  const access = await requireOwner('/studio/dominios')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>
  const domains = (await listDomains(await createClient())).filter((d) => !d.redirectToPrimary)
  return (
    <>
      <div className="space-y-1">
        <h1 className="font-serif text-4xl font-semibold">{t('domains.title')}</h1>
        <p className="text-muted-foreground">{t('domains.intro')}</p>
      </div>
      <DomainAlertsCard />
      {domains.length === 0 ? (
        <p className="text-muted-foreground">{t('domains.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-2 font-medium">{t('domains.columns.domain')}</th>
                <th className="px-4 py-2 font-medium">{t('domains.columns.event')}</th>
                <th className="px-4 py-2 font-medium">{t('domains.columns.status')}</th>
                <th className="px-4 py-2 font-medium">{t('domains.columns.renewsAt')}</th>
                <th className="px-4 py-2 font-medium">{t('domains.columns.includedUntil')}</th>
              </tr>
            </thead>
            <tbody>
              {domains.map((d) => (
                <tr key={d.id} className="border-t" data-testid="domain-row">
                  <td className="px-4 py-2 font-mono">{d.domain}</td>
                  <td className="px-4 py-2">
                    {d.event ? (
                      <Link
                        href={`/studio/convites/${d.event.id}?separador=domain`}
                        className="underline underline-offset-4"
                      >
                        {d.event.title}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-2">
                    <DomainStatusBadge status={d.status} />
                  </td>
                  <td className="px-4 py-2">{fmt(d.registration?.renewsAt)}</td>
                  <td className="px-4 py-2">{fmt(d.registration?.includedUntil)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
