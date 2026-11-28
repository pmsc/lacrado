import { getTranslations } from 'next-intl/server'

import { Button } from '@/components/ui/button'
import { SIGN_OUT_PATH } from '@/lib/auth/paths'

/** Formulário POST para /auth/signout (funciona sem JavaScript). */
export async function SignOutButton({ next }: { next: string }) {
  const t = await getTranslations('auth')
  return (
    <form method="post" action={SIGN_OUT_PATH}>
      <input type="hidden" name="next" value={next} />
      <Button type="submit" variant="outline" size="sm">
        {t('signOut')}
      </Button>
    </form>
  )
}
