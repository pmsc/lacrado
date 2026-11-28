import { Suspense } from 'react'
import { headers } from 'next/headers'
import { getTranslations } from 'next-intl/server'

import { SignOutButton } from '@/components/auth/sign-out-button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { requireEventMember } from '@/lib/auth/guards'
import { BASE_PATH_HEADER } from '@/lib/hosts'
import { createClient } from '@/lib/supabase/server'

/** Admin do cliente — Fase 1: só prova o acesso (membro do convite ou owner). */
export default function AdminPage({ params }: PageProps<'/sites/[slug]/admin'>) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10">
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <AdminHome slug={params.then((p) => p.slug)} />
      </Suspense>
    </main>
  )
}

async function AdminHome({ slug: slugPromise }: { slug: Promise<string> }) {
  const [slug, h, t] = await Promise.all([slugPromise, headers(), getTranslations('admin')])
  const base = h.get(BASE_PATH_HEADER) ?? ''
  const access = await requireEventMember(slug, `${base}/admin`)
  if (!access.ok) return <p role="alert">{t('noAccess')}</p>

  const supabase = await createClient()
  const { count } = await supabase
    .from('submissions')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', access.event.id)
    .is('deleted_at', null)

  return (
    <Card>
      <CardHeader>
        <CardDescription>
          {t('title')} · {t(`role.${access.role}`)}
        </CardDescription>
        <h1 className="text-2xl leading-none font-semibold" data-testid="admin-event-title">
          {access.event.title}
        </h1>
      </CardHeader>
      <CardContent className="space-y-6">
        <p className="text-lg" data-testid="admin-replies">
          {t('replies', { count: count ?? 0 })}
        </p>
        <p className="text-sm text-muted-foreground">{t('placeholder')}</p>
        <SignOutButton next={`${base}/admin`} />
      </CardContent>
    </Card>
  )
}
