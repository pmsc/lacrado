import 'server-only'

import { blockInstancesSchema, type BlockInstance } from '@/features/blocks/schema'
import type { PublicEvent } from '@/features/events/schema'
import { fieldSchemaSchema, type FieldSchema } from '@/features/forms/schema'
import {
  themeOverridesSchema,
  themeTokensSchema,
  type ThemeOverrides,
  type ThemeTokens,
} from '@/features/themes/schema'
import { getEventFeatures, type Features } from '@/lib/features'
import { createClient } from '@/lib/supabase/server'

/**
 * Dados do Studio, lidos com a sessão do owner (o RLS deixa-o ler e escrever tudo).
 * Usado pelas páginas do Studio e pela pré-visualização (também de rascunhos).
 */

export type StudioTheme = {
  id: string
  slug: string
  name: Record<string, string>
  eventTypeId: string | null
  tokens: ThemeTokens
  isCustom: boolean
}
export type StudioForm = {
  id: string
  key: string
  kind: 'rsvp' | 'registration' | 'custom'
  title: Record<string, string>
  schema: FieldSchema
  opens_at: string | null
  closes_at: string | null
  capacity: number | null
  is_active: boolean
  replies: number
}

export async function listStudioEvents() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('events')
    .select(
      'id, slug, title, status, starts_at, updated_at, event_type:event_types(slug, name), submissions(count)',
    )
    .order('updated_at', { ascending: false })
  return (data ?? []).map((e) => ({
    id: e.id,
    slug: e.slug,
    title: e.title,
    status: e.status,
    startsAt: e.starts_at,
    type: e.event_type
      ? { slug: e.event_type.slug, name: e.event_type.name as Record<string, string> }
      : null,
    replies: (e.submissions as unknown as { count: number }[])[0]?.count ?? 0,
  }))
}

export async function listCatalog() {
  const supabase = await createClient()
  const [{ data: types }, { data: themes }, { data: packages }] = await Promise.all([
    supabase
      .from('event_types')
      .select(
        'id, slug, name, description, field_schema, default_blocks, default_rsvp_schema, default_form_kind, is_active, sort_order',
      )
      .order('sort_order'),
    supabase
      .from('themes')
      .select('id, slug, name, event_type_id, tokens, is_custom, is_active, sort_order')
      .order('sort_order'),
    supabase.from('packages').select('id, slug, name, features, sort_order').order('sort_order'),
  ])
  return {
    types: (types ?? []).map((t) => ({
      ...t,
      name: t.name as Record<string, string>,
      description: (t.description ?? {}) as Record<string, string>,
      fieldSchema: fieldSchemaSchema.safeParse(t.field_schema).data ?? {
        version: 1 as const,
        fields: [],
      },
      rsvpSchema: fieldSchemaSchema.safeParse(t.default_rsvp_schema).data ?? {
        version: 1 as const,
        fields: [],
      },
    })),
    themes: (themes ?? []).flatMap((th): StudioTheme[] => {
      const tokens = themeTokensSchema.safeParse(th.tokens)
      if (!tokens.success || !th.is_active) return []
      return [
        {
          id: th.id,
          slug: th.slug,
          name: th.name as Record<string, string>,
          eventTypeId: th.event_type_id,
          tokens: tokens.data,
          isCustom: th.is_custom,
        },
      ]
    }),
    packages: (packages ?? []).map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name as Record<string, string>,
      features: getEventFeatures(p.features, {}),
    })),
  }
}

export type EditorEvent = {
  id: string
  slug: string
  title: string
  status: 'draft' | 'published' | 'closed' | 'archived'
  eventTypeId: string
  themeId: string | null
  themeOverrides: ThemeOverrides
  details: Record<string, unknown>
  blocks: BlockInstance[]
  packageId: string | null
  extraFeatures: Record<string, unknown>
  locales: string[]
  defaultLocale: string
  startsAt: string | null
  endsAt: string | null
  timezone: string
  rsvpDeadline: string | null
  hasPassword: boolean
  features: Features
  forms: StudioForm[]
}

export async function getEditorEvent(id: string): Promise<EditorEvent | null> {
  const supabase = await createClient()
  const [{ data: e }, { data: forms }, { data: internal }] = await Promise.all([
    supabase.from('events').select('*, package:packages(features)').eq('id', id).maybeSingle(),
    supabase
      .from('event_forms')
      .select(
        'id, key, kind, title, schema, opens_at, closes_at, capacity, is_active, submissions(count)',
      )
      .eq('event_id', id)
      .order('sort_order')
      .order('created_at'),
    supabase.from('event_internal').select('page_password_hash').eq('event_id', id).maybeSingle(),
  ])
  if (!e) return null
  return {
    id: e.id,
    slug: e.slug,
    title: e.title,
    status: e.status,
    eventTypeId: e.event_type_id,
    themeId: e.theme_id,
    themeOverrides: themeOverridesSchema.safeParse(e.theme_overrides).data ?? {},
    details: (e.details ?? {}) as Record<string, unknown>,
    blocks: blockInstancesSchema.safeParse(e.blocks).data ?? [],
    packageId: e.package_id,
    extraFeatures: (e.features ?? {}) as Record<string, unknown>,
    locales: e.locales,
    defaultLocale: e.default_locale,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    timezone: e.timezone,
    rsvpDeadline: e.rsvp_deadline,
    hasPassword: Boolean(internal?.page_password_hash),
    features: getEventFeatures(e.package?.features, e.features),
    forms: (forms ?? []).map((f) => ({
      id: f.id,
      key: f.key,
      kind: f.kind,
      title: (f.title ?? {}) as Record<string, string>,
      schema: fieldSchemaSchema.safeParse(f.schema).data ?? { version: 1, fields: [] },
      opens_at: f.opens_at,
      closes_at: f.closes_at,
      capacity: f.capacity,
      is_active: f.is_active,
      replies: (f.submissions as unknown as { count: number }[])[0]?.count ?? 0,
    })),
  }
}

/**
 * Convite do Studio no formato da página pública (para a pré-visualização).
 * `tokens` permite pré-visualizar um tema ainda não gravado.
 */
export async function previewEvent(id: string, tokens?: ThemeTokens): Promise<PublicEvent | null> {
  const event = await getEditorEvent(id)
  if (!event) return null
  const supabase = await createClient()
  const [{ data: theme }, { data: type }, { data: pkg }] = await Promise.all([
    event.themeId
      ? supabase.from('themes').select('slug, tokens').eq('id', event.themeId).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from('event_types').select('slug').eq('id', event.eventTypeId).maybeSingle(),
    event.packageId
      ? supabase.from('packages').select('features').eq('id', event.packageId).maybeSingle()
      : Promise.resolve({ data: null }),
  ])
  const baseTokens = tokens ?? themeTokensSchema.safeParse(theme?.tokens).data
  return {
    id: event.id,
    slug: event.slug,
    locked: false,
    status: 'published',
    event_type: type?.slug ?? null,
    theme: baseTokens ? { slug: theme?.slug ?? 'pre-visualizacao', tokens: baseTokens } : null,
    theme_overrides: tokens ? {} : event.themeOverrides,
    details: event.details,
    blocks: event.blocks,
    features: {
      ...((pkg?.features as Record<string, unknown> | null) ?? {}),
      ...event.extraFeatures,
    },
    locales: event.locales,
    default_locale: event.defaultLocale,
    starts_at: event.startsAt,
    ends_at: event.endsAt,
    timezone: event.timezone,
    rsvp_deadline: event.rsvpDeadline,
    has_password: event.hasPassword,
    forms: event.forms
      .filter((f) => f.is_active)
      .map((f) => ({
        id: f.id,
        key: f.key,
        kind: f.kind,
        title: f.title,
        schema: f.schema,
        opens_at: f.opens_at,
        closes_at: f.closes_at ?? event.rsvpDeadline,
        capacity: f.capacity,
      })),
  }
}
