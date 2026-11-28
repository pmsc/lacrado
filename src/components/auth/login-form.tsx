'use client'

import { useActionState } from 'react'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { requestLoginCode, verifyLoginCode, type LoginState } from '@/lib/auth/actions'

type Props = {
  next: string
  /** Erro vindo do URL (ex.: link expirado). */
  initialError?: 'link'
}

/** Login sem password: email → código de 6 dígitos (ou link mágico no mesmo email). */
export function LoginForm({ next, initialError }: Props) {
  const t = useTranslations('auth')
  const initial: LoginState = { step: 'email', email: '', next }
  const [emailState, sendCode, sending] = useActionState(requestLoginCode, initial)
  const [codeState, verifyCode, verifying] = useActionState(verifyLoginCode, initial)

  // O passo do código começa quando o envio do email teve sucesso.
  const onCodeStep = emailState.step === 'code'
  const email = onCodeStep ? emailState.email : ''
  const error = onCodeStep ? codeState.error : (emailState.error ?? initialError)

  if (!onCodeStep) {
    return (
      <form action={sendCode} className="space-y-4" noValidate>
        <input type="hidden" name="next" value={next} />
        <div className="space-y-2">
          <Label htmlFor="email">{t('emailLabel')}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            defaultValue={emailState.email}
            placeholder={t('emailPlaceholder')}
            aria-invalid={error === 'invalid_email' || undefined}
            aria-describedby={error ? 'login-error' : undefined}
          />
        </div>
        {error ? <ErrorMessage code={error} /> : null}
        <Button type="submit" className="w-full" disabled={sending}>
          {sending ? t('sending') : t('sendCode')}
        </Button>
      </form>
    )
  }

  return (
    <form action={verifyCode} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="email" value={email} />
      <p className="text-sm text-muted-foreground" role="status">
        {t('codeSent')}
      </p>
      <div className="space-y-2">
        <Label htmlFor="token">{t('codeLabel')}</Label>
        <Input
          id="token"
          name="token"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6,10}"
          maxLength={10}
          required
          autoFocus
          className="text-center font-mono text-lg tracking-[0.5em]"
          aria-invalid={error === 'invalid_code' || undefined}
          aria-describedby={error ? 'login-error' : undefined}
        />
      </div>
      {error ? <ErrorMessage code={error} /> : null}
      <Button type="submit" className="w-full" disabled={verifying}>
        {verifying ? t('verifying') : t('verify')}
      </Button>
      <Button
        type="button"
        variant="link"
        className="w-full"
        onClick={() => window.location.reload()}
      >
        {t('otherEmail')}
      </Button>
    </form>
  )
}

function ErrorMessage({ code }: { code: NonNullable<LoginState['error']> | 'link' }) {
  const t = useTranslations('auth.errors')
  return (
    <p id="login-error" role="alert" className="text-sm text-destructive">
      {t(code)}
    </p>
  )
}
