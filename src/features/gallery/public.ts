import 'server-only'

import { cacheLife, cacheTag } from 'next/cache'

import { clientEnv } from '@/lib/env/client'
import { getEventFeatures } from '@/lib/features'
import { createAdminClient } from '@/lib/supabase/admin'

export const BUCKET = 'event-media'
export const photosTag = (slug: string) => `fotos:${slug}`

/** URL pública de um ficheiro do bucket (é público; os caminhos levam o id do convite). */
export function photoUrl(path: string) {
  return `${clientEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`
}

export type PublicPhoto = { id: string; url: string; caption: string | null }

/**
 * Fotos da galeria pós-evento de um convite publicado (feature `post_event_gallery`).
 * Em cache; as ações da galeria invalidam com `updateTag(photosTag(slug))`.
 */
export async function getEventPhotos(slug: string): Promise<PublicPhoto[]> {
  'use cache'
  cacheTag(photosTag(slug))
  cacheLife('hours')
  const admin = createAdminClient()
  const { data: event } = await admin
    .from('events')
    .select('id, features, package:packages(features)')
    .eq('slug', slug)
    .in('status', ['published', 'closed'])
    .maybeSingle()
  if (!event || !getEventFeatures(event.package?.features, event.features).post_event_gallery) {
    return []
  }
  const { data } = await admin
    .from('event_photos')
    .select('id, path, caption')
    .eq('event_id', event.id)
    .order('sort')
    .order('created_at')
  return (data ?? []).map((p) => ({ id: p.id, url: photoUrl(p.path), caption: p.caption }))
}
