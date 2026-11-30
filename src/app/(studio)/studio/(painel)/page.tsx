import { getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { Suspense } from 'react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DomainAlertsCard } from '@/features/domains/alerts-card'
import { listStudioEvents } from '@/features/studio/data'
import { EventsList } from '@/features/studio/events-list'
import { StudioNav } from '@/features/studio/nav'
import { requireOwner } from '@/lib/auth/guards'
import { clientEnv } from '@/lib/env/client'

/** Painel do Studio: resumo por estado e lista de convites. */
export default function StudioPage() {
  return (
    <>
      <StudioNav />
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <Suspense fallback={<p className="text-muted-foreground">…</p>}>
          <Dashboard />
        </Suspense>
      </main>
    </>
  )
}

const STATUSES = ['draft', 'published', 'closed', 'archived'] as const

async function Dashboard() {
  await connection()
  const access = await requireOwner('/studio')
  const t = await getTranslations('studio')
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>

  const events = await listStudioEvents()
  const counts = Object.fromEntries(
    STATUSES.map((s) => [s, events.filter((e) => e.status === s).length]),
  )

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-4xl font-semibold" data-testid="studio-greeting">
        {t('greeting', { name: access.user.full_name ?? access.user.email })}
      </h1>
      <DomainAlertsCard />
      <Card>
        <CardHeader>
          <CardTitle>{t('eventsByStatus')}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STATUSES.map((s) => (
              <div key={s}>
                <dt className="text-sm text-muted-foreground">{t(`status.${s}`)}</dt>
                <dd className="font-serif text-3xl font-semibold" data-testid={`count-${s}`}>
                  {counts[s]}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <section aria-labelledby="convites-titulo" className="space-y-3">
        <h2 id="convites-titulo" className="font-serif text-2xl font-semibold">
          {t('list.title')}
        </h2>
        <EventsList events={events} inviteBase={`${clientEnv.NEXT_PUBLIC_SITE_URL}/c`} />
      </section>
    </div>
  )
}
