import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'

import { LoginForm } from '@/components/auth/login-form'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { safeNext } from '@/lib/auth/paths'

/** Login do Studio (dono da plataforma). */
export default async function StudioLoginPage({ searchParams }: PageProps<'/auth/login'>) {
  const t = await getTranslations('auth')
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <h1 className="text-xl leading-none font-semibold">{t('studioTitle')}</h1>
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

async function Form({ searchParams }: Pick<PageProps<'/auth/login'>, 'searchParams'>) {
  const params = await searchParams
  return (
    <LoginForm
      next={safeNext(params.next, '/studio')}
      initialError={params.error === 'link' ? 'link' : undefined}
    />
  )
}
