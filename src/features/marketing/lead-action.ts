'use server'

import { headers } from 'next/headers'
import { after } from 'next/server'
import { getTranslations } from 'next-intl/server'

import { checkSpam, clientIp } from '@/lib/anti-spam'
import { renderEmail } from '@/lib/email/layout'
import { sendMail } from '@/lib/email/transport'
import { clientEnv } from '@/lib/env/client'
import { serverEnv } from '@/lib/env/server'
import { createAdminClient } from '@/lib/supabase/admin'

import { leadSchema } from './lead-schema'

export type LeadState =
  | { status: 'idle' }
  | { status: 'ok' }
  | {
      status: 'error'
      error: 'invalid' | 'consent' | 'spam' | 'rateLimited' | 'captcha' | 'unknown'
      fields?: string[]
    }

const opt = (v: FormDataEntryValue | null) =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined

/** Pedido de proposta do site: valida, guarda em `leads` e avisa o owner por email. */
export async function submitLead(_prev: LeadState, formData: FormData): Promise<LeadState> {
  const h = await headers()
  const verdict = await checkSpam(formData, {
    key: 'lead',
    ip: clientIp(h),
    limit: 5,
    windowMs: 60 * 60_000,
  })
  if (verdict === 'bot') return { status: 'ok' }
  if (verdict === 'too_fast') return { status: 'error', error: 'spam' }
  if (verdict === 'rate_limited') return { status: 'error', error: 'rateLimited' }
  if (verdict === 'captcha') return { status: 'error', error: 'captcha' }

  const parsed = leadSchema.safeParse({
    name: formData.get('name'),
    email: String(formData.get('email') ?? '')
      .trim()
      .toLowerCase(),
    phone: opt(formData.get('phone')),
    eventType: opt(formData.get('eventType')),
    eventDate: opt(formData.get('eventDate')),
    package: opt(formData.get('package')),
    message: formData.get('message'),
    locale: formData.get('locale') === 'en' ? 'en' : 'pt',
  })
  if (!parsed.success) {
    return {
      status: 'error',
      error: 'invalid',
      fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))],
    }
  }
  if (formData.get('consent') !== 'on') return { status: 'error', error: 'consent' }
  const lead = parsed.data

  const { error } = await createAdminClient()
    .from('leads')
    .insert({
      name: lead.name,
      email: lead.email,
      phone: lead.phone ?? null,
      event_type_slug: lead.eventType ?? null,
      event_date: lead.eventDate ?? null,
      package_slug: lead.package ?? null,
      message: lead.message,
      locale: lead.locale,
      source: 'site',
      consent_at: new Date().toISOString(),
    })
  if (error) {
    console.error('[leads] falhou a gravação', error.message)
    return { status: 'error', error: 'unknown' }
  }

  after(async () => {
    const owner = serverEnv().OWNER_EMAIL
    const tOwner = await getTranslations({ locale: 'pt', namespace: 'site.email' })
    const tLead = await getTranslations({ locale: lead.locale, namespace: 'site.email' })
    const rows: [string, string][] = [
      ['Email', lead.email],
      ...(lead.phone ? [['Telemóvel', lead.phone] as [string, string]] : []),
      ...(lead.eventType ? [['Tipo de evento', lead.eventType] as [string, string]] : []),
      ...(lead.eventDate ? [['Data', lead.eventDate] as [string, string]] : []),
      ...(lead.package ? [['Pacote', lead.package] as [string, string]] : []),
      ['Mensagem', lead.message],
    ]
    const jobs: Promise<unknown>[] = []
    if (owner) {
      const mail = renderEmail({
        lang: 'pt',
        preheader: tOwner('ownerIntro', { name: lead.name }),
        title: tOwner('ownerTitle'),
        paragraphs: [tOwner('ownerIntro', { name: lead.name })],
        rows,
        button: {
          href: `${clientEnv.NEXT_PUBLIC_SITE_URL}/studio/pedidos`,
          label: tOwner('ownerButton'),
        },
        footer: tOwner('footer'),
      })
      jobs.push(
        sendMail({
          to: owner,
          replyTo: lead.email,
          subject: tOwner('ownerSubject', { name: lead.name }),
          ...mail,
        }),
      )
    }
    const ack = renderEmail({
      lang: lead.locale,
      preheader: tLead('leadIntro', { name: lead.name }),
      title: tLead('leadTitle'),
      paragraphs: [tLead('leadIntro', { name: lead.name })],
      footer: tLead('footer'),
    })
    jobs.push(sendMail({ to: lead.email, subject: tLead('leadSubject'), ...ack }))
    await Promise.allSettled(jobs)
  })
  return { status: 'ok' }
}
