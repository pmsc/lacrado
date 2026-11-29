import 'server-only'

import { fieldSchemaSchema, type FieldSchema } from '@/features/forms/schema'
import { themeTokensSchema, type ThemeTokens } from '@/features/themes/schema'
import { FALLBACK_TOKENS } from '@/features/invite/context'
import { requireEventMember } from '@/lib/auth/guards'
import { getEventFeatures, type Features } from '@/lib/features'
import { createClient } from '@/lib/supabase/server'

import type { ResponseRow } from './responses'

export type AdminForm = {
  id: string
  key: string
  title: Record<string, string>
  schema: FieldSchema
}

export type AdminData = {
  event: {
    id: string
    slug: string
    title: string
    status: string
    defaultLocale: string
    settings: Record<string, unknown>
  }
  role: 'owner' | 'host' | 'viewer'
  features: Features
  tokens: ThemeTokens
  forms: AdminForm[]
  rows: Record<string, ResponseRow[]>
  /** Pode adicionar/editar/apagar respostas (host com a feature, ou owner). */
  canEdit: boolean
  canManage: boolean
}

/**
 * Dados do admin de um convite, lidos com a sessão do utilizador (o RLS só deixa
 * ver o convite a membros e ao owner). Devolve null se não tiver acesso.
 */
export async function loadAdminData(slug: string, next: string): Promise<AdminData | null> {
  const access = await requireEventMember(slug, next)
  if (!access.ok) return null
  const supabase = await createClient()

  const [{ data: event }, { data: forms }, { data: submissions }] = await Promise.all([
    supabase
      .from('events')
      .select(
        'id, slug, title, status, settings, features, default_locale, theme:themes(tokens), package:packages(features)',
      )
      .eq('id', access.event.id)
      .single(),
    supabase
      .from('event_forms')
      .select('id, key, title, schema')
      .eq('event_id', access.event.id)
      .order('sort_order')
      .order('created_at'),
    supabase
      .from('submissions')
      .select('id, form_id, data, attending, party_size, origin, locale, created_at, updated_at')
      .eq('event_id', access.event.id)
      .is('deleted_at', null)
      .order('created_at', { ascending: false }),
  ])
  if (!event) return null

  const features = getEventFeatures(event.package?.features, event.features)
  const tokens = themeTokensSchema.safeParse(event.theme?.tokens)
  const parsedForms: AdminForm[] = (forms ?? []).flatMap((f) => {
    const schema = fieldSchemaSchema.safeParse(f.schema)
    return schema.success
      ? [
          {
            id: f.id,
            key: f.key,
            title: (f.title ?? {}) as Record<string, string>,
            schema: schema.data,
          },
        ]
      : []
  })
  const rows: Record<string, ResponseRow[]> = Object.fromEntries(
    parsedForms.map((f) => [f.key, []]),
  )
  for (const s of submissions ?? []) {
    const form = parsedForms.find((f) => f.id === s.form_id)
    if (!form) continue
    rows[form.key]!.push({
      id: s.id,
      data: (s.data ?? {}) as Record<string, unknown>,
      attending: s.attending,
      party_size: s.party_size,
      origin: s.origin,
      locale: s.locale,
      created_at: s.created_at,
      updated_at: s.updated_at,
    })
  }

  const canManage = access.role === 'owner' || access.role === 'host'
  return {
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      status: event.status,
      defaultLocale: event.default_locale,
      settings: (event.settings ?? {}) as Record<string, unknown>,
    },
    role: access.role,
    features,
    tokens: tokens.success ? tokens.data : FALLBACK_TOKENS,
    forms: parsedForms,
    rows,
    canEdit: access.role === 'owner' || (access.role === 'host' && features.admin_edit),
    canManage,
  }
}
