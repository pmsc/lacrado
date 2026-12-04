'use server'

import { headers } from 'next/headers'
import { refresh } from 'next/cache'
import { z } from 'zod'

import { renderEmail } from '@/lib/email/layout'
import { emailConfigured, sendMail } from '@/lib/email/transport'
import { requireOwner } from '@/lib/auth/guards'
import { getEventFeatures } from '@/lib/features'
import { originFromHeaders } from '@/lib/request-origin'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

/**
 * Clientes e acessos (Studio, só owner). Os clientes não se registam: o owner cria
 * a conta e gera um LINK DE ACESSO para enviar (ex.: WhatsApp). Assim funciona já,
 * mesmo sem SMTP próprio no Supabase; com Resend configurado, o link segue também
 * por email.
 */

export type AccessResult =
  { ok: true; link: string; emailed: boolean; userId: string } | { ok: false; error: string }

async function assertOwner() {
  const access = await requireOwner('/studio')
  if (!access.ok) throw new Error('forbidden')
}

/** Link de login (magic link) que passa pelo nosso /auth/confirm e segue para `next`. */
async function accessLink(email: string, next: string) {
  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email })
  if (error || !data.properties?.hashed_token) throw error ?? new Error('link')
  const origin = originFromHeaders(await headers())
  const url = new URL('/auth/confirm', origin)
  url.searchParams.set('token_hash', data.properties.hashed_token)
  url.searchParams.set('type', 'magiclink')
  url.searchParams.set('next', next)
  return url.toString()
}

async function sendAccessEmail(email: string, name: string, link: string, eventTitle?: string) {
  if (!emailConfigured()) return false
  const mail = renderEmail({
    lang: 'pt',
    preheader: 'O seu acesso ao RSVP Studio',
    title: 'O seu acesso ao RSVP Studio',
    paragraphs: [
      `Olá${name ? `, ${name}` : ''}!`,
      eventTitle
        ? `Já pode acompanhar as respostas ao convite "${eventTitle}".`
        : 'A sua conta no RSVP Studio está pronta.',
      'O botão abaixo é válido durante pouco tempo. Depois, entre com o seu email e o código que lhe enviarmos.',
    ],
    button: { href: link, label: 'Entrar' },
    footer: 'Enviado por RSVP Studio — convites digitais.',
  })
  return (await sendMail({ to: email, subject: 'O seu acesso ao RSVP Studio', ...mail })) === 'sent'
}

const inviteSchema = z.object({
  email: z.email().transform((e) => e.trim().toLowerCase()),
  name: z.string().trim().max(120).optional(),
  eventId: z.uuid().optional(),
  role: z.enum(['host', 'viewer']).default('host'),
})

/** Cria (ou reutiliza) a conta do cliente, dá acesso ao convite e devolve o link. */
export async function inviteClient(input: z.input<typeof inviteSchema>): Promise<AccessResult> {
  await assertOwner()
  const parsed = inviteSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'email' }
  const { email, name, eventId, role } = parsed.data
  const admin = createAdminClient()

  let { data: profile } = await admin
    .from('profiles')
    .select('id, role, full_name')
    .eq('email', email)
    .maybeSingle()
  if (!profile) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: name ? { full_name: name } : {},
    })
    if (error || !data.user) return { ok: false, error: error?.message ?? 'create' }
    profile = { id: data.user.id, role: 'client', full_name: name ?? null }
  }

  let next = '/'
  let eventTitle: string | undefined
  if (eventId) {
    const result = await grantAccess(eventId, profile.id, role)
    if (!result.ok) return result
    next = `/c/${result.slug}/admin`
    eventTitle = result.title
  }
  try {
    const link = await accessLink(email, next)
    const emailed = await sendAccessEmail(email, name ?? profile.full_name ?? '', link, eventTitle)
    refresh()
    return { ok: true, link, emailed, userId: profile.id }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'link' }
  }
}

/** Novo link de acesso para um cliente que já existe. */
export async function newAccessLink(userId: string, eventId?: string): Promise<AccessResult> {
  await assertOwner()
  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('email')
    .eq('id', userId)
    .maybeSingle()
  if (!profile?.email) return { ok: false, error: 'user' }
  let next = '/'
  if (eventId) {
    const { data: event } = await admin
      .from('events')
      .select('slug')
      .eq('id', eventId)
      .maybeSingle()
    if (event) next = `/c/${event.slug}/admin`
  }
  try {
    return { ok: true, link: await accessLink(profile.email, next), emailed: false, userId }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'link' }
  }
}

async function grantAccess(
  eventId: string,
  userId: string,
  role: 'host' | 'viewer',
): Promise<{ ok: true; slug: string; title: string } | { ok: false; error: string }> {
  const supabase = await createClient()
  const { data: event } = await supabase
    .from('events')
    .select('slug, title, features, package:packages(features), event_members(user_id, role)')
    .eq('id', eventId)
    .single()
  if (!event) return { ok: false, error: 'event' }
  const features = getEventFeatures(event.package?.features, event.features)
  const hosts = (event.event_members ?? []).filter((m) => m.role === 'host' && m.user_id !== userId)
  if (role === 'host' && hosts.length >= 1 && !features.multiple_hosts) {
    return { ok: false, error: 'multipleHosts' }
  }
  const { error } = await supabase
    .from('event_members')
    .upsert({ event_id: eventId, user_id: userId, role }, { onConflict: 'event_id,user_id' })
  if (error) return { ok: false, error: error.message }
  return { ok: true, slug: event.slug, title: event.title }
}

export async function addMember(eventId: string, userId: string, role: 'host' | 'viewer') {
  await assertOwner()
  const result = await grantAccess(eventId, userId, role)
  refresh()
  return result.ok ? { ok: true as const } : result
}

export async function removeMember(eventId: string, userId: string) {
  await assertOwner()
  const supabase = await createClient()
  const { error } = await supabase
    .from('event_members')
    .delete()
    .eq('event_id', eventId)
    .eq('user_id', userId)
  refresh()
  return error ? { ok: false as const, error: error.message } : { ok: true as const }
}
