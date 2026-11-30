'use server'

import { createHash, randomBytes } from 'node:crypto'

import { headers } from 'next/headers'
import { after } from 'next/server'
import { z } from 'zod'

import { getVisibleEventWithAccess } from '@/features/events/resolve'
import type { PublicEvent, PublicForm } from '@/features/events/schema'
import { buildBlockContext, effectiveLocale } from '@/features/invite/context'
import { sendSubmissionEmails } from '@/features/notifications/submission-emails'
import { checkSpam, clientIp } from '@/lib/anti-spam'
import { BASE_PATH_HEADER } from '@/lib/hosts'
import { originFromHeaders } from '@/lib/request-origin'
import { createAdminClient } from '@/lib/supabase/admin'

import { fieldSchemaSchema } from './schema'
import { normalizeRsvp, parseAnswers, valuesFromFormData, type FieldErrors } from './submission'

/** Estado devolvido ao formulário do convidado. */
export type ResponseState =
  | { status: 'idle' }
  | { status: 'ok'; editUrl: string | null }
  | {
      status: 'error'
      error:
        | 'invalid'
        | 'consent_required'
        | 'closed'
        | 'not_open'
        | 'full'
        | 'spam'
        | 'rate_limited'
        | 'captcha'
        | 'unknown'
        | 'already_answered'
        | 'too_many'
      fields?: FieldErrors
    }

const metaSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,63}$/),
  form_key: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
  locale: z.string().regex(/^[a-z]{2}$/),
})

const RPC_ERRORS = [
  'closed',
  'not_open',
  'full',
  'consent_required',
  'already_answered',
  'too_many',
] as const

/** Token do link pessoal (`?g=`), enviado pelo formulário quando o convidado é conhecido. */
const guestTokenSchema = z.string().regex(/^[a-z0-9-]{8,64}$/)

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function deadlineOf(event: PublicEvent, form: PublicForm) {
  return form.closes_at ?? event.rsvp_deadline
}

/** O link de edição vale até ao fim do período de respostas (ou 30 dias depois do evento). */
function tokenExpiry(event: PublicEvent, form: PublicForm) {
  const base = deadlineOf(event, form) ?? event.ends_at ?? event.starts_at
  const ms = base ? new Date(base).getTime() + 30 * 86_400_000 : Date.now() + 365 * 86_400_000
  return new Date(Math.max(ms, Date.now() + 86_400_000)).toISOString()
}

async function publicUrls(locale: string, defaultLocale: string) {
  const h = await headers()
  const base = `${originFromHeaders(h)}${h.get(BASE_PATH_HEADER) ?? ''}`
  const langPath = locale === defaultLocale && locale === 'pt' ? '' : `/${locale}`
  return {
    edit: (token: string) => `${base}${langPath}/resposta/${token}`,
    admin: `${base}/admin`,
  }
}

async function loadForm(slug: string, formKey: string, locale: string) {
  const access = await getVisibleEventWithAccess(slug)
  if (!access) return null
  const form = access.event.forms.find((f) => f.key === formKey)
  const schema = fieldSchemaSchema.safeParse(form?.schema)
  const effective = effectiveLocale(access.event, locale)
  if (!form || !schema.success || !effective) return null
  return { ...access, form, schema: schema.data, locale: effective }
}

/** Resposta nova de um convidado (RSVP, inscrição…). */
export async function submitResponse(
  _prev: ResponseState,
  formData: FormData,
): Promise<ResponseState> {
  const meta = metaSchema.safeParse({
    slug: formData.get('slug'),
    form_key: formData.get('form_key'),
    locale: formData.get('locale'),
  })
  if (!meta.success) return { status: 'error', error: 'unknown' }
  const { slug, form_key, locale } = meta.data

  const h = await headers()
  const verdict = await checkSpam(formData, { key: `rsvp:${slug}`, ip: clientIp(h) })
  // Bots que caem na armadilha recebem um "ok" falso (sem pistas para se adaptarem).
  if (verdict === 'bot') return { status: 'ok', editUrl: null }
  if (verdict === 'too_fast') return { status: 'error', error: 'spam' }
  if (verdict !== 'ok') return { status: 'error', error: verdict }

  const loaded = await loadForm(slug, form_key, locale)
  if (!loaded) return { status: 'error', error: 'closed' }
  const { event, form, schema, password } = loaded

  const parsed = parseAnswers(schema, valuesFromFormData(schema, formData))
  if (!parsed.ok) return { status: 'error', error: 'invalid', fields: parsed.errors }
  if (formData.get('consent') !== 'on') return { status: 'error', error: 'consent_required' }

  const { attending, partySize } = normalizeRsvp(parsed.data)
  const guestToken = guestTokenSchema.safeParse(formData.get('guest'))
  const token = randomBytes(32).toString('base64url')
  const { data, error } = await createAdminClient().rpc('submit_form', {
    p_slug: slug,
    p_form_key: form_key,
    p_data: parsed.data as never,
    p_attending: attending as boolean,
    p_party_size: partySize as number,
    p_locale: loaded.locale,
    p_consent: true,
    p_token_hash: hashToken(token),
    p_token_expires_at: tokenExpiry(event, form),
    ...(password ? { p_password: password } : {}),
    ...(guestToken.success && event.features.guest_links ? { p_guest_token: guestToken.data } : {}),
  })
  if (error) {
    console.error(`[rsvp ${slug}] submit_form falhou`, error.message)
    return { status: 'error', error: 'unknown' }
  }
  const result = data as { ok: boolean; error?: string }
  if (!result.ok) {
    const code = RPC_ERRORS.find((e) => e === result.error) ?? 'closed'
    return { status: 'error', error: code }
  }

  const urls = await publicUrls(loaded.locale, event.default_locale)
  const editUrl = urls.edit(token)
  const ctx = await buildBlockContext(event, loaded.locale)
  after(() =>
    sendSubmissionEmails({
      ctx,
      schema,
      data: parsed.data,
      editUrl,
      adminUrl: urls.admin,
      deadline: deadlineOf(event, form),
    }),
  )
  return { status: 'ok', editUrl }
}

/** Alteração de uma resposta pelo link mágico do convidado. */
export async function updateResponse(
  _prev: ResponseState,
  formData: FormData,
): Promise<ResponseState> {
  const meta = metaSchema.safeParse({
    slug: formData.get('slug'),
    form_key: formData.get('form_key'),
    locale: formData.get('locale'),
  })
  const token = z.string().min(20).max(100).safeParse(formData.get('token'))
  if (!meta.success || !token.success) return { status: 'error', error: 'unknown' }
  const { slug, form_key, locale } = meta.data

  const h = await headers()
  const verdict = await checkSpam(formData, { key: `rsvp-edit:${slug}`, ip: clientIp(h) })
  if (verdict === 'bot' || verdict === 'too_fast') return { status: 'error', error: 'spam' }
  if (verdict !== 'ok') return { status: 'error', error: verdict }

  const loaded = await loadForm(slug, form_key, locale)
  if (!loaded) return { status: 'error', error: 'closed' }

  const parsed = parseAnswers(loaded.schema, valuesFromFormData(loaded.schema, formData))
  if (!parsed.ok) return { status: 'error', error: 'invalid', fields: parsed.errors }

  const { attending, partySize } = normalizeRsvp(parsed.data)
  const { data, error } = await createAdminClient().rpc('update_submission_by_token', {
    p_token_hash: hashToken(token.data),
    p_data: parsed.data as never,
    p_attending: attending as boolean,
    p_party_size: partySize as number,
  })
  if (error) {
    console.error(`[rsvp ${slug}] update_submission_by_token falhou`, error.message)
    return { status: 'error', error: 'unknown' }
  }
  const result = data as { ok: boolean; error?: string }
  if (!result.ok) {
    const code = RPC_ERRORS.find((e) => e === result.error) ?? 'closed'
    return { status: 'error', error: code }
  }

  const urls = await publicUrls(loaded.locale, loaded.event.default_locale)
  const ctx = await buildBlockContext(loaded.event, loaded.locale)
  after(() =>
    sendSubmissionEmails({
      ctx,
      schema: loaded.schema,
      data: parsed.data,
      editUrl: urls.edit(token.data),
      adminUrl: urls.admin,
      deadline: deadlineOf(loaded.event, loaded.form),
      isEdit: true,
    }),
  )
  return { status: 'ok', editUrl: urls.edit(token.data) }
}
