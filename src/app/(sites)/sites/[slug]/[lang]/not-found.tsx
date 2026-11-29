import { getTranslations } from 'next-intl/server'

import { Seal } from '@/components/brand/seal'
import { BrandShell } from '@/features/invite/brand-shell'

export default async function InviteNotFound() {
  const t = await getTranslations('notFound')
  return (
    <BrandShell>
      <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
        <Seal size={64} />
        <h1 className="font-heading text-4xl">{t('title')}</h1>
        <p className="max-w-sm text-muted">{t('body')}</p>
      </main>
    </BrandShell>
  )
}
