'use server'

import { refresh } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'

import { fieldSchemaSchema } from '@/features/forms/schema'
import {
  normalizeRsvp,
  parseAnswers,
  valuesFromFormData,
  type FieldErrors,
} from '@/features/forms/submission'
import { requireEventMember } from '@/lib/auth/guards'
import { getEventFeatures } from '@/lib/features'
import { BASE_PATH_HEADER } from '@/lib/hosts'
import { createClient } from '@/lib/supabase/server'

/**
 * Ações do admin do anfitrião. Correm com a sessão do utilizador: o RLS é a
 * barreira final (só hosts e owner escrevem; viewer só lê); aqui verifica-se
 * também a funcionalidade do pacote (`admin_edit`).
 */

export type AdminFormState =
  | { status: 'idle' }
  | { status: 'ok' }
  | { status: 'error'; error: 'invalid' | 'forbidden' | 'unknown'; fields?: FieldErrors }

const slugSchema = z.string().regex(/^[a-z0-9-]{1,63}$/)

async function editableEvent(slug: string) {
  const base = (await headers()).get(BASE_PATH_HEADER) ?? ''
  const access = await requireEventMember(slug, `${base}/admin`)
  if (!access.ok || access.role === 'viewer') return null
  const supabase = await createClient()
  const { data: event } = await supabase
    .from('events')
    .select('id, features, package:packages(features)')
    .eq('id', access.event.id)
    .single()
  if (!event) return null
  const features = getEventFeatures(event.package?.features, event.features)
  const canEdit = access.role === 'owner' || features.admin_edit
  return { supabase, eventId: event.id, features, canEdit }
}

export async function saveAdminResponse(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const slug = slugSchema.safeParse(formData.get('slug'))
  const formKey = z.string().min(1).safeParse(formData.get('form_key'))
  const id = z
    .uuid()
    .optional()
    .safeParse(formData.get('id') || undefined)
  if (!slug.success || !formKey.success || !id.success) return { status: 'error', error: 'unknown' }

  const ctx = await editableEvent(slug.data)
  if (!ctx?.canEdit) return { status: 'error', error: 'forbidden' }

  const { data: form } = await ctx.supabase
    .from('event_forms')
    .select('id, schema')
    .eq('event_id', ctx.eventId)
    .eq('key', formKey.data)
    .single()
  const schema = fieldSchemaSchema.safeParse(form?.schema)
  if (!form || !schema.success) return { status: 'error', error: 'unknown' }

  const parsed = parseAnswers(schema.data, valuesFromFormData(schema.data, formData))
  if (!parsed.ok) return { status: 'error', error: 'invalid', fields: parsed.errors }
  const { attending, partySize } = normalizeRsvp(parsed.data)
  const values = { data: parsed.data as never, attending, party_size: partySize }

  const { error } = id.data
    ? await ctx.supabase
        .from('submissions')
        .update(values)
        .eq('id', id.data)
        .eq('event_id', ctx.eventId)
        .is('deleted_at', null)
    : await ctx.supabase.from('submissions').insert({
        ...values,
        event_id: ctx.eventId,
        form_id: form.id,
        origin: 'admin',
        locale: 'pt',
      })
  if (error) {
    console.error('[admin] gravar resposta falhou', error.message)
    return { status: 'error', error: error.code === '42501' ? 'forbidden' : 'unknown' }
  }
  refresh()
  return { status: 'ok' }
}

/** Apagar = soft delete (`deleted_at`): sai da lista e das exportações. */
export async function deleteAdminResponse(formData: FormData) {
  const slug = slugSchema.safeParse(formData.get('slug'))
  const id = z.uuid().safeParse(formData.get('id'))
  if (!slug.success || !id.success) return
  const ctx = await editableEvent(slug.data)
  if (!ctx?.canEdit) return
  const { error } = await ctx.supabase
    .from('submissions')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id.data)
    .eq('event_id', ctx.eventId)
  if (error) console.error('[admin] apagar resposta falhou', error.message)
  refresh()
}

export type SettingsState = { status: 'idle' | 'ok' | 'error' }

export async function saveEventSettings(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const slug = slugSchema.safeParse(formData.get('slug'))
  if (!slug.success) return { status: 'error' }
  const ctx = await editableEvent(slug.data)
  if (!ctx) return { status: 'error' }
  const settings: Record<string, boolean> = {}
  if (ctx.features.email_notifications) {
    settings.notify_each_response = formData.get('notify_each_response') === 'on'
  }
  if (ctx.features.daily_digest) settings.daily_digest = formData.get('daily_digest') === 'on'
  const { error } = await ctx.supabase.rpc('update_event_settings', {
    p_event_id: ctx.eventId,
    p_settings: settings,
  })
  if (error) return { status: 'error' }
  refresh()
  return { status: 'ok' }
}
