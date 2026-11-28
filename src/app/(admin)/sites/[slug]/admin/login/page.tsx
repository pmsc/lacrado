import { Suspense } from 'react'
import { headers } from 'next/headers'
import { getTranslations } from 'next-intl/server'

import { LoginForm } from '@/components/auth/login-form'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { safeNext } from '@/lib/auth/paths'
import { BASE_PATH_HEADER } from '@/lib/hosts'

/** Login do anfitrião, no host do próprio convite (subdomínio, /c/<slug> ou domínio próprio). */
export default async function AdminLoginPage({
  searchParams,
}: PageProps<'/sites/[slug]/admin/login'>) {
  const t = await getTranslations('auth')
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <h1 className="text-xl leading-none font-semibold">{t('adminTitle')}</h1>
          <CardDescription>{t('adminSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense>
            <Form searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  )
}

async function Form({
  searchParams,
}: Pick<PageProps<'/sites/[slug]/admin/login'>, 'searchParams'>) {
  const [params, h] = await Promise.all([searchParams, headers()])
  const base = h.get(BASE_PATH_HEADER) ?? ''
  return (
    <LoginForm
      next={safeNext(params.next, `${base}/admin`)}
      initialError={params.error === 'link' ? 'link' : undefined}
    />
  )
}
