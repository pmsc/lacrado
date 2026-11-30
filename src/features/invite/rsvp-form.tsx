'use client'

import Script from 'next/script'
import { startTransition, useActionState, useEffect, useState } from 'react'

import { useNow } from '@/features/blocks/components/countdown.client'
import { submitResponse, updateResponse, type ResponseState } from '@/features/forms/actions'
import { DynamicFields, type FieldClasses } from '@/features/forms/fields'
import type { FieldDefinition } from '@/features/forms/schema'
import { HONEYPOT_FIELD_NAME, STARTED_FIELD_NAME } from '@/features/forms/spam-fields'

import { useGuest } from './guest.client'

export type RsvpLabels = {
  submit: string
  submitting: string
  save: string
  saving: string
  required: string
  invalid: string
  optional: string
  consent: string
  privacy: string
  successTitle: string
  successBody: string
  editLink: string
  copyLink: string
  linkCopied: string
  editSaved: string
  notOpen: string
  closed: string
  full: string
  consentRequired: string
  fixErrors: string
  spam: string
  rateLimited: string
  captcha: string
  unknown: string
  alreadyAnswered: string
  tooMany: string
}

const CLASSES: FieldClasses = {
  field: 'rsvp-field',
  label: 'rsvp-label',
  help: 'rsvp-help',
  input: 'input',
  choice: 'rsvp-choice',
  error: 'rsvp-error',
}

type Props = {
  mode: 'new' | 'edit'
  slug: string
  formKey: string
  locale: string
  fields: FieldDefinition[]
  labels: RsvpLabels
  privacyHref: string
  turnstileSiteKey: string | null
  initial?: Record<string, unknown>
  token?: string
  opensAt?: string | null
  closesAt?: string | null
}

const ERROR_LABEL: Record<Extract<ResponseState, { status: 'error' }>['error'], keyof RsvpLabels> =
  {
    invalid: 'fixErrors',
    consent_required: 'consentRequired',
    closed: 'closed',
    not_open: 'notOpen',
    full: 'full',
    spam: 'spam',
    rate_limited: 'rateLimited',
    captcha: 'captcha',
    unknown: 'unknown',
    already_answered: 'alreadyAnswered',
    too_many: 'tooMany',
  }

export function RsvpForm(props: Props) {
  const { mode, labels } = props
  const [state, action, pending] = useActionState<ResponseState, FormData>(
    mode === 'new' ? submitResponse : updateResponse,
    { status: 'idle' },
  )
  const [started, setStarted] = useState('')
  const now = useNow()
  // Link pessoal: nome pré-preenchido e resposta ligada ao convidado (só em respostas novas).
  const guestContext = useGuest()
  const guest = mode === 'new' ? guestContext : null
  // eslint-disable-next-line react-hooks/set-state-in-effect -- hora de abertura do formulário (anti-spam)
  useEffect(() => setStarted(String(Date.now())), [])

  if (state.status === 'ok') {
    return mode === 'new' ? (
      <Success labels={labels} editUrl={state.editUrl} />
    ) : (
      <p role="status" className="font-heading text-2xl">
        {labels.editSaved}
      </p>
    )
  }

  const notOpen = props.opensAt && now !== null && now < new Date(props.opensAt).getTime()
  const closed = props.closesAt && now !== null && now > new Date(props.closesAt).getTime()
  if (notOpen || closed) {
    return <p className="text-muted">{notOpen ? labels.notOpen : labels.closed}</p>
  }

  if (guest?.responded) {
    return (
      <p role="status" className="text-muted" data-testid="guest-responded">
        {labels.alreadyAnswered}
      </p>
    )
  }

  const error = state.status === 'error' ? state : null
  const nameField = props.fields.find((f) => f.key === 'name')
  const initial =
    props.initial ?? (guest && nameField ? { [nameField.key]: guest.name } : undefined)
  return (
    <form
      // Envio manual (sem `action=`): o React 19 limpa o formulário depois de uma ação, e
      // depois de um erro o convidado perderia o que escreveu.
      onSubmit={(e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        startTransition(() => action(data))
      }}
      className="rsvp-form text-left"
      noValidate={false}
      // Volta a montar quando o convidado é conhecido, para aplicar os valores iniciais.
      key={guest?.token ?? 'generico'}
    >
      {guest ? <input type="hidden" name="guest" value={guest.token} /> : null}
      <input type="hidden" name="slug" value={props.slug} />
      <input type="hidden" name="form_key" value={props.formKey} />
      <input type="hidden" name="locale" value={props.locale} />
      <input type="hidden" name={STARTED_FIELD_NAME} value={started} />
      {props.token ? <input type="hidden" name="token" value={props.token} /> : null}
      {/* Campo-armadilha: invisível para pessoas, preenchido por bots. */}
      <div aria-hidden="true" className="rsvp-trap">
        <label>
          Website
          <input type="text" name={HONEYPOT_FIELD_NAME} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <DynamicFields
        fields={props.fields}
        locale={props.locale}
        initial={initial}
        errors={error?.fields}
        labels={{ required: labels.required, invalid: labels.invalid, optional: labels.optional }}
        classes={CLASSES}
        idPrefix={`${props.formKey}`}
      />

      {mode === 'new' ? (
        <label className="rsvp-choice rsvp-consent">
          <input type="checkbox" name="consent" required />
          <span>
            {labels.consent}{' '}
            <a href={props.privacyHref} className="link" target="_blank" rel="noopener">
              {labels.privacy}
            </a>
          </span>
        </label>
      ) : null}

      {props.turnstileSiteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="lazyOnload"
          />
          <div
            className="cf-turnstile"
            data-sitekey={props.turnstileSiteKey}
            data-language={props.locale}
          />
        </>
      ) : null}

      {error ? (
        <p role="alert" className="rsvp-error rsvp-error-summary">
          {labels[ERROR_LABEL[error.error]]}
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary w-full" disabled={pending || !started}>
        {mode === 'new'
          ? pending
            ? labels.submitting
            : labels.submit
          : pending
            ? labels.saving
            : labels.save}
      </button>
    </form>
  )
}

function Success({ labels, editUrl }: { labels: RsvpLabels; editUrl: string | null }) {
  const [copied, setCopied] = useState(false)
  return (
    <div role="status" className="text-center">
      <p className="font-heading text-4xl">{labels.successTitle}</p>
      {editUrl ? (
        <>
          <p className="mt-4 text-muted">{labels.successBody}</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a href={editUrl} className="btn btn-secondary">
              {labels.editLink}
            </a>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(editUrl)
                  setCopied(true)
                } catch {}
              }}
            >
              <span aria-live="polite">{copied ? labels.linkCopied : labels.copyLink}</span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}
