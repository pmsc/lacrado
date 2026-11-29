import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'

import { SignOutButton } from '@/components/auth/sign-out-button'
import { Wordmark } from '@/components/brand/seal'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { requireOwner } from '@/lib/auth/guards'
import { createClient } from '@/lib/supabase/server'

/** Dashboard mínimo do Studio (Fase 1: só prova o acesso do owner). */
export default async function StudioPage() {
  const t = await getTranslations('studio')
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 space-y-8 px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <Wordmark />
        <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase">
          {t('title')}
        </p>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  )
}

const STATUSES = ['draft', 'published', 'closed', 'archived'] as const

async function Dashboard() {
  const access = await requireOwner('/studio')
  const t = await getTranslations('studio')
  if (!access.ok) {
    return <p role="alert">{t('noAccess')}</p>
  }

  const supabase = await createClient()
  const { data: events } = await supabase.from('events').select('status')
  const counts = Object.fromEntries(
    STATUSES.map((s) => [s, (events ?? []).filter((e) => e.status === s).length]),
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight" data-testid="studio-greeting">
          {t('greeting', { name: access.user.full_name ?? access.user.email })}
        </h1>
        <SignOutButton next="/studio" />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{t('eventsByStatus')}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {STATUSES.map((s) => (
              <div key={s}>
                <dt className="text-sm text-muted-foreground">{t(`status.${s}`)}</dt>
                <dd className="text-2xl font-semibold" data-testid={`count-${s}`}>
                  {counts[s]}
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <p className="text-sm text-muted-foreground">{t('placeholder')}</p>
    </div>
  )
}
