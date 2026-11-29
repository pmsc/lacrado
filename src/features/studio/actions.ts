'use server'

import { randomUUID } from 'node:crypto'

import { refresh, updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { blockPropsSchemas } from '@/features/blocks/props'
import { blockInstanceSchema, blockTemplatesSchema, BLOCK_TYPES } from '@/features/blocks/schema'
import { eventCacheTag } from '@/features/events/schema'
import { fieldSchemaSchema } from '@/features/forms/schema'
import { themeOverridesSchema, themeTokensSchema } from '@/features/themes/schema'
import { requireOwner } from '@/lib/auth/guards'
import { localeCodeSchema } from '@/lib/i18n/localized'
import { localToIso } from '@/lib/dates'
import { isValidSlug } from '@/lib/reserved-slugs'
import { createClient } from '@/lib/supabase/server'

/**
 * Ações do Studio (só owner; o RLS volta a verificar). Cada gravação de um convite
 * publicado invalida a cache da página pública (`updateTag`).
 */

export type ActionResult = { ok: true } | { ok: false; error: string }

async function owner() {
  const access = await requireOwner('/studio')
  if (!access.ok) throw new Error('forbidden')
  return createClient()
}

function zodMessage(error: z.ZodError) {
  return error.issues
    .slice(0, 3)
    .map((i) => `${i.path.join('.') || '—'}: ${i.message}`)
    .join('; ')
}

async function invalidate(slugs: (string | null | undefined)[]) {
  for (const slug of new Set(slugs.filter(Boolean) as string[])) updateTag(eventCacheTag(slug))
}

async function touchedEvent(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const { data } = await supabase.from('events').select('slug').eq('id', id).maybeSingle()
  await invalidate([data?.slug])
}

// ── Endereço ────────────────────────────────────────────────────────────────

export async function checkSlug(slug: string, exceptId?: string) {
  const supabase = await owner()
  if (!isValidSlug(slug)) return { valid: false, available: false }
  let query = supabase.from('events').select('id').eq('slug', slug)
  if (exceptId) query = query.neq('id', exceptId)
  const { data } = await query.maybeSingle()
  return { valid: true, available: !data }
}

// ── Criar ───────────────────────────────────────────────────────────────────

const createSchema = z.object({
  typeId: z.uuid(),
  title: z.string().trim().min(2).max(200),
  slug: z.string().refine(isValidSlug, 'Endereço inválido'),
  startsAt: z.string().optional(),
  packageId: z.uuid().optional(),
  locales: z.array(localeCodeSchema).min(1).default(['pt']),
})

export type CreateState = { error?: string }

export async function createEvent(_prev: CreateState, formData: FormData): Promise<CreateState> {
  const supabase = await owner()
  const parsed = createSchema.safeParse({
    typeId: formData.get('typeId'),
    title: formData.get('title'),
    slug: String(formData.get('slug') ?? '')
      .trim()
      .toLowerCase(),
    startsAt: formData.get('startsAt') || undefined,
    packageId: formData.get('packageId') || undefined,
    locales: formData.getAll('locales').map(String).filter(Boolean),
  })
  if (!parsed.success) return { error: zodMessage(parsed.error) }
  const input = parsed.data

  const { data: type } = await supabase
    .from('event_types')
    .select('id, slug, default_blocks, default_rsvp_schema, default_form_kind')
    .eq('id', input.typeId)
    .single()
  if (!type) return { error: 'type' }
  const { data: themes } = await supabase
    .from('themes')
    .select('id, event_type_id')
    .eq('is_active', true)
    .or(`event_type_id.eq.${type.id},event_type_id.is.null`)
    .order('sort_order')
  const theme = themes?.find((t) => t.event_type_id === type.id) ?? themes?.[0]

  // Os presets do tipo são COPIADOS: mudar o tipo depois não mexe neste convite.
  const blocks = (blockTemplatesSchema.safeParse(type.default_blocks).data ?? []).map((b) => ({
    ...b,
    id: `${b.type}-${randomUUID().slice(0, 8)}`,
  }))
  const startsAt = input.startsAt ? localToIso(input.startsAt, 'Europe/Lisbon') : null
  const { data: event, error } = await supabase
    .from('events')
    .insert({
      slug: input.slug,
      title: input.title,
      event_type_id: type.id,
      theme_id: theme?.id ?? null,
      package_id: input.packageId ?? null,
      locales: input.locales,
      default_locale: input.locales[0]!,
      starts_at: startsAt,
      details:
        type.slug === 'workshop' || type.slug === 'corporativo' || type.slug === 'personalizado'
          ? { title: input.title }
          : {},
      blocks: blocks as never,
    })
    .select('id')
    .single()
  if (error || !event)
    return { error: error?.code === '23505' ? 'slugTaken' : (error?.message ?? 'unknown') }

  await supabase.from('event_forms').insert({
    event_id: event.id,
    key: 'rsvp',
    kind: type.default_form_kind,
    title:
      type.default_form_kind === 'registration'
        ? { pt: 'Inscrição', en: 'Registration' }
        : { pt: 'Confirme a sua presença', en: 'Will you join us?' },
    schema: type.default_rsvp_schema ?? { version: 1, fields: [] },
  })
  redirect(`/studio/convites/${event.id}`)
}

// ── Gravar partes do convite ────────────────────────────────────────────────

const basicsSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().refine(isValidSlug, 'Endereço inválido'),
  startsAt: z.iso.datetime({ offset: true }).nullable(),
  endsAt: z.iso.datetime({ offset: true }).nullable(),
  rsvpDeadline: z.iso.datetime({ offset: true }).nullable(),
  timezone: z.string().min(1).max(64),
  locales: z.array(localeCodeSchema).min(1),
  defaultLocale: localeCodeSchema,
  packageId: z.uuid().nullable(),
})

export async function saveBasics(
  id: string,
  input: z.input<typeof basicsSchema>,
): Promise<ActionResult> {
  const supabase = await owner()
  const parsed = basicsSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  const b = parsed.data
  if (!b.locales.includes(b.defaultLocale)) return { ok: false, error: 'defaultLocale' }
  const { data: before } = await supabase
    .from('events')
    .select('slug, status')
    .eq('id', id)
    .single()
  if (before && before.status !== 'draft' && before.slug !== b.slug)
    return { ok: false, error: 'slugLocked' }
  const { error } = await supabase
    .from('events')
    .update({
      title: b.title,
      slug: b.slug,
      starts_at: b.startsAt,
      ends_at: b.endsAt,
      rsvp_deadline: b.rsvpDeadline,
      timezone: b.timezone,
      locales: b.locales,
      default_locale: b.defaultLocale,
      package_id: b.packageId,
    })
    .eq('id', id)
  if (error) return { ok: false, error: error.code === '23505' ? 'slugTaken' : error.message }
  await invalidate([before?.slug, b.slug])
  return { ok: true }
}

export async function saveDetails(
  id: string,
  details: Record<string, unknown>,
): Promise<ActionResult> {
  const supabase = await owner()
  const parsed = z.record(z.string(), z.unknown()).safeParse(details)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  const { error } = await supabase
    .from('events')
    .update({ details: parsed.data as never })
    .eq('id', id)
  if (error) return { ok: false, error: error.message }
  await touchedEvent(supabase, id)
  return { ok: true }
}

export async function saveBlocks(id: string, blocks: unknown[]): Promise<ActionResult> {
  const supabase = await owner()
  const parsed = z.array(blockInstanceSchema).safeParse(blocks)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  for (const block of parsed.data) {
    const props = blockPropsSchemas[block.type].safeParse(block.props)
    if (!props.success) return { ok: false, error: `${block.type}: ${zodMessage(props.error)}` }
  }
  if (new Set(parsed.data.map((b) => b.id)).size !== parsed.data.length)
    return { ok: false, error: 'ids' }
  const { error } = await supabase
    .from('events')
    .update({ blocks: parsed.data as never })
    .eq('id', id)
  if (error) return { ok: false, error: error.message }
  await touchedEvent(supabase, id)
  return { ok: true }
}

export async function saveTheme(
  id: string,
  input: { themeId: string | null; overrides: unknown },
): Promise<ActionResult> {
  const supabase = await owner()
  const overrides = themeOverridesSchema.safeParse(input.overrides)
  if (!overrides.success) return { ok: false, error: zodMessage(overrides.error) }
  const { error } = await supabase
    .from('events')
    .update({ theme_id: input.themeId, theme_overrides: overrides.data as never })
    .eq('id', id)
  if (error) return { ok: false, error: error.message }
  await touchedEvent(supabase, id)
  return { ok: true }
}

const formInput = z.object({
  id: z.uuid().optional(),
  key: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
  kind: z.enum(['rsvp', 'registration', 'custom']),
  title: z.record(z.string(), z.string()),
  schema: fieldSchemaSchema,
  opens_at: z.iso.datetime({ offset: true }).nullable(),
  closes_at: z.iso.datetime({ offset: true }).nullable(),
  capacity: z.number().int().positive().nullable(),
  is_active: z.boolean(),
})

export async function saveForms(
  id: string,
  forms: unknown[],
): Promise<ActionResult & { ids?: Record<string, string> }> {
  const supabase = await owner()
  const parsed = z.array(formInput).min(1).safeParse(forms)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  if (new Set(parsed.data.map((f) => f.key)).size !== parsed.data.length)
    return { ok: false, error: 'keys' }

  const { data: existing } = await supabase
    .from('event_forms')
    .select('id, submissions(count)')
    .eq('event_id', id)
  const keep = new Set(parsed.data.map((f) => f.id).filter(Boolean))
  for (const old of existing ?? []) {
    if (keep.has(old.id)) continue
    const replies = (old.submissions as unknown as { count: number }[])[0]?.count ?? 0
    // Com respostas não se apaga (perdiam-se as respostas): fica desativado.
    if (replies > 0)
      await supabase.from('event_forms').update({ is_active: false }).eq('id', old.id)
    else await supabase.from('event_forms').delete().eq('id', old.id)
  }
  const ids: Record<string, string> = {}
  for (const [index, f] of parsed.data.entries()) {
    const row = {
      key: f.key,
      kind: f.kind,
      title: f.title,
      schema: f.schema as never,
      opens_at: f.opens_at,
      closes_at: f.closes_at,
      capacity: f.capacity,
      is_active: f.is_active,
      sort_order: index,
    }
    const { data, error } = f.id
      ? await supabase
          .from('event_forms')
          .update(row)
          .eq('id', f.id)
          .eq('event_id', id)
          .select('id')
          .single()
      : await supabase
          .from('event_forms')
          .insert({ ...row, event_id: id })
          .select('id')
          .single()
    if (error) return { ok: false, error: error.message }
    ids[f.key] = data.id
  }
  await touchedEvent(supabase, id)
  return { ok: true, ids }
}

export async function setStatus(
  id: string,
  status: 'draft' | 'published' | 'closed' | 'archived',
): Promise<ActionResult> {
  const supabase = await owner()
  const { error } = await supabase.from('events').update({ status }).eq('id', id)
  if (error) return { ok: false, error: error.message }
  await touchedEvent(supabase, id)
  refresh()
  return { ok: true }
}

export async function setPassword(id: string, password: string): Promise<ActionResult> {
  const supabase = await owner()
  const { error } = await supabase.rpc('set_event_password', {
    p_event_id: id,
    p_password: password.trim(),
  })
  if (error) return { ok: false, error: error.message }
  await touchedEvent(supabase, id)
  refresh()
  return { ok: true }
}

// ── Catálogo: tipos e temas ─────────────────────────────────────────────────

const typeInput = z.object({
  id: z.uuid().optional(),
  slug: z.string().regex(/^[a-z0-9-]{2,40}$/),
  name: z.object({ pt: z.string().trim().min(2), en: z.string().trim().optional() }),
  description: z.object({ pt: z.string().optional(), en: z.string().optional() }).optional(),
  field_schema: fieldSchemaSchema,
  default_blocks: blockTemplatesSchema,
  default_rsvp_schema: fieldSchemaSchema,
  default_form_kind: z.enum(['rsvp', 'registration', 'custom']),
  is_active: z.boolean(),
})

export async function saveEventType(input: unknown): Promise<ActionResult & { id?: string }> {
  const supabase = await owner()
  const parsed = typeInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  const { id, ...row } = parsed.data
  const values = {
    ...row,
    field_schema: row.field_schema as never,
    default_blocks: row.default_blocks as never,
    default_rsvp_schema: row.default_rsvp_schema as never,
  }
  const result = id
    ? await supabase.from('event_types').update(values).eq('id', id).select('id').single()
    : await supabase.from('event_types').insert(values).select('id').single()
  if (result.error)
    return { ok: false, error: result.error.code === '23505' ? 'slugTaken' : result.error.message }
  refresh()
  return { ok: true, id: result.data.id }
}

const themeInput = z.object({
  id: z.uuid().optional(),
  slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  name: z.object({ pt: z.string().trim().min(2), en: z.string().trim().optional() }),
  event_type_id: z.uuid().nullable(),
  tokens: themeTokensSchema,
  is_custom: z.boolean().default(false),
  is_active: z.boolean().default(true),
})

export async function saveThemeRecord(input: unknown): Promise<ActionResult & { id?: string }> {
  const supabase = await owner()
  const parsed = themeInput.safeParse(input)
  if (!parsed.success) return { ok: false, error: zodMessage(parsed.error) }
  const { id, ...row } = parsed.data
  const values = { ...row, tokens: row.tokens as never }
  const result = id
    ? await supabase.from('themes').update(values).eq('id', id).select('id').single()
    : await supabase.from('themes').insert(values).select('id').single()
  if (result.error)
    return { ok: false, error: result.error.code === '23505' ? 'slugTaken' : result.error.message }
  // Os convites com este tema passam a ter tokens novos: invalidar as páginas deles.
  if (id) {
    const { data: events } = await supabase.from('events').select('slug').eq('theme_id', id)
    await invalidate((events ?? []).map((e) => e.slug))
  }
  refresh()
  return { ok: true, id: result.data.id }
}

export async function blockTypes() {
  return BLOCK_TYPES
}
