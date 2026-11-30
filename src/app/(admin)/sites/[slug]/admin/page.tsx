import { headers } from 'next/headers'
import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import QRCode from 'qrcode'
import { Suspense } from 'react'

import { SignOutButton } from '@/components/auth/sign-out-button'
import { Seal } from '@/components/brand/seal'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { loadAdminData } from '@/features/admin/load'
import { computeStats, type ResponseStats } from '@/features/admin/responses'
import { ResponsesTable } from '@/features/admin/responses-table'
import { SettingsPanel } from '@/features/admin/settings-panel'
import { SharePanel } from '@/features/admin/share-panel'
import { activeDomainFor } from '@/features/domains/data'
import { answerableFields } from '@/features/forms/submission'
import { emailConfigured } from '@/lib/email/transport'
import { BASE_PATH_HEADER } from '@/lib/hosts'
import { pickLocalized } from '@/lib/i18n/localized'
import { originFromHeaders } from '@/lib/request-origin'
import { createClient } from '@/lib/supabase/server'

/** Área do anfitrião: resumo, respostas (tabela, CRUD, exportação), partilha e notificações. */
export default function AdminPage({ params }: PageProps<'/sites/[slug]/admin'>) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<p className="text-muted-foreground">…</p>}>
        <AdminHome slug={params.then((p) => p.slug)} />
      </Suspense>
    </main>
  )
}

async function AdminHome({ slug: slugPromise }: { slug: Promise<string> }) {
  // Sempre por pedido (sessão do utilizador): nada desta página é pré-renderizado.
  await connection()
  const [slug, h, t] = await Promise.all([slugPromise, headers(), getTranslations('admin')])
  const base = h.get(BASE_PATH_HEADER) ?? ''
  const data = await loadAdminData(slug, `${base}/admin`)
  if (!data) return <p role="alert">{t('noAccess')}</p>

  // Com domínio próprio ativo (Fase 6), partilha-se esse endereço.
  const customDomain = await activeDomainFor(await createClient(), data.event.id)
  const inviteUrl = customDomain
    ? `https://${customDomain}`
    : `${originFromHeaders(h)}${base}` || '/'
  const qrSvg = await QRCode.toString(inviteUrl, {
    type: 'svg',
    margin: 1,
    color: { dark: '#23201D' },
  })
  const mainForm = data.forms[0]
  const mainRows = mainForm ? (data.rows[mainForm.key] ?? []) : []
  const stats = mainForm ? computeStats(mainRows, mainForm.schema) : null
  const { features } = data
  const showSettings = data.canManage && (features.email_notifications || features.daily_digest)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <Seal size={48} />
          <div>
            <p className="text-sm text-muted-foreground">
              {t('title')} · {t(`role.${data.role}`)}
            </p>
            <h1
              className="font-serif text-3xl font-semibold sm:text-4xl"
              data-testid="admin-event-title"
            >
              {data.event.title}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline">
            <a href={inviteUrl} target="_blank" rel="noopener">
              {t('viewInvite')}
            </a>
          </Button>
          <SignOutButton next={`${base}/admin`} />
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl">{t('stats.title')}</CardTitle>
          <CardDescription data-testid="admin-replies">
            {t('replies', { count: mainRows.length })}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {features.stats && stats ? (
            <Stats stats={stats} t={t} />
          ) : (
            <p className="text-sm text-muted-foreground">{t('stats.upgrade')}</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-serif text-2xl">{t('table.title')}</CardTitle>
          <CardDescription>
            {t('export.note')}
            {!features.pdf_export ? ` ${t('export.pdfUpgrade')}` : ''}
            {data.role !== 'viewer' && !data.canEdit ? ` ${t('editUpgrade')}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsesTable
            slug={data.event.slug}
            forms={data.forms.map((f) => ({
              key: f.key,
              title: pickLocalized(f.title, 'pt') || f.key,
              fields: answerableFields(f.schema),
            }))}
            rows={data.rows}
            canEdit={data.canEdit}
            exports={{ excel: features.excel_export, pdf: features.pdf_export }}
          />
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-2xl">{t('share.title')}</CardTitle>
          </CardHeader>
          <CardContent>
            <SharePanel url={inviteUrl} qrSvg={qrSvg} slug={data.event.slug} />
          </CardContent>
        </Card>
        {showSettings ? (
          <Card>
            <CardHeader>
              <CardTitle className="font-serif text-2xl">{t('settings.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <SettingsPanel
                slug={data.event.slug}
                notify={
                  features.email_notifications
                    ? data.event.settings.notify_each_response !== false
                    : null
                }
                digest={features.daily_digest ? data.event.settings.daily_digest === true : null}
                emailActive={emailConfigured()}
              />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  )
}

function Stats({
  stats,
  t,
}: {
  stats: ResponseStats
  t: Awaited<ReturnType<typeof getTranslations<'admin'>>>
}) {
  const tiles = [
    { label: t('stats.yes'), value: stats.yes, id: 'yes' },
    { label: t('stats.no'), value: stats.no, id: 'no' },
    { label: t('stats.people'), value: stats.people, id: 'people' },
    { label: t('stats.noReply'), value: '—', id: 'no-reply', note: t('stats.noReplyNote') },
  ]
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.id} className="rounded-lg border bg-background p-4">
            <dt className="text-sm text-muted-foreground">{tile.label}</dt>
            <dd className="mt-1 font-serif text-4xl font-semibold" data-testid={`stat-${tile.id}`}>
              {tile.value}
            </dd>
            {tile.note ? <dd className="mt-1 text-xs text-muted-foreground">{tile.note}</dd> : null}
          </div>
        ))}
      </dl>
      {stats.options.length || stats.dietary ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {stats.options.map((option) => (
            <div key={option.key}>
              <h3 className="text-sm font-semibold">
                {option.label}{' '}
                <span className="font-normal text-muted-foreground">· {t('stats.options')}</span>
              </h3>
              <ul className="mt-2 space-y-1 text-sm">
                {option.counts.map((c) => (
                  <li key={c.value} className="flex justify-between gap-4 border-b py-1">
                    <span>{c.label}</span>
                    <span className="font-semibold tabular-nums">{c.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {stats.dietary ? (
            <div>
              <h3 className="text-sm font-semibold">{t('stats.dietary')}</h3>
              {stats.dietary.notes.length ? (
                <ul className="mt-2 space-y-1 text-sm">
                  {stats.dietary.notes.map((n, i) => (
                    <li key={i} className="border-b py-1">
                      <span className="font-medium">{n.name}:</span> {n.text}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">{t('stats.none')}</p>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
