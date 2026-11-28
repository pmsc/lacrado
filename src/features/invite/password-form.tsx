'use client'

import { useActionState } from 'react'

import { Seal } from '@/components/brand/seal'
import { unlockInvite, type UnlockState } from '@/features/events/actions'

type Labels = {
  title: string
  body: string
  label: string
  submit: string
  submitting: string
  error: string
  rateLimited: string
}

export function PasswordForm({ slug, labels }: { slug: string; labels: Labels }) {
  const [state, action, pending] = useActionState<UnlockState, FormData>(unlockInvite, {})
  const error =
    state.error === 'rate_limited' ? labels.rateLimited : state.error ? labels.error : null

  return (
    <main className="flex min-h-svh items-center justify-center px-6 py-16">
      <form action={action} className="card w-full max-w-sm p-8 text-center">
        <Seal size={72} className="mx-auto" />
        <h1 className="font-heading mt-6 text-4xl">{labels.title}</h1>
        <p className="mt-3 text-muted">{labels.body}</p>
        <input type="hidden" name="slug" value={slug} />
        <label htmlFor="password" className="mt-8 block text-left text-sm font-semibold">
          {labels.label}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'password-erro' : undefined}
          className="input mt-2"
        />
        {error ? (
          <p id="password-erro" role="alert" className="mt-3 text-left text-sm text-primary">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary mt-6 w-full" disabled={pending}>
          {pending ? labels.submitting : labels.submit}
        </button>
      </form>
    </main>
  )
}
