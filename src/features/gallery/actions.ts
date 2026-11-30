'use server'

import { randomUUID } from 'node:crypto'

import { refresh, updateTag } from 'next/cache'
import { z } from 'zod'

import { manageAccess } from '@/features/guests/access'
import { createAdminClient } from '@/lib/supabase/admin'

import { MAX_PHOTO_BYTES } from './constants'
import { BUCKET, photosTag } from './public'

export type GalleryResult =
  | { ok: true; path?: string; token?: string }
  | { ok: false; error: 'forbidden' | 'invalid' | 'unknown'; detail?: string }

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

async function galleryAccess(slug: string) {
  const access = await manageAccess(slug)
  return access?.features.post_event_gallery ? access : null
}

/**
 * Passo 1 do upload: o servidor confirma que é anfitrião (ou owner) e devolve um URL de
 * upload assinado para `events/<id>/galeria/<uuid>.<ext>`. O browser envia o ficheiro
 * diretamente para o Storage (sem passar pelo servidor da app).
 */
export async function createPhotoUpload(
  slug: string,
  contentType: string,
  size: number,
): Promise<GalleryResult> {
  const access = await galleryAccess(slug)
  if (!access) return { ok: false, error: 'forbidden' }
  const ext = TYPES[contentType]
  if (!ext || size <= 0 || size > MAX_PHOTO_BYTES) return { ok: false, error: 'invalid' }
  const path = `events/${access.event.id}/galeria/${randomUUID()}.${ext}`
  const { data, error } = await createAdminClient().storage.from(BUCKET).createSignedUploadUrl(path)
  if (error || !data) return { ok: false, error: 'unknown', detail: error?.message }
  return { ok: true, path: data.path, token: data.token }
}

/** Passo 2: regista a foto carregada (com a sessão do utilizador; o RLS verifica). */
export async function addPhoto(slug: string, path: string): Promise<GalleryResult> {
  const access = await galleryAccess(slug)
  if (!access) return { ok: false, error: 'forbidden' }
  if (!path.startsWith(`events/${access.event.id}/galeria/`)) return { ok: false, error: 'invalid' }
  const { data: last } = await access.supabase
    .from('event_photos')
    .select('sort')
    .eq('event_id', access.event.id)
    .order('sort', { ascending: false })
    .limit(1)
    .maybeSingle()
  const { error } = await access.supabase
    .from('event_photos')
    .insert({ event_id: access.event.id, path, sort: (last?.sort ?? 0) + 1 })
  if (error) return { ok: false, error: 'unknown', detail: error.message }
  updateTag(photosTag(slug))
  refresh()
  return { ok: true }
}

export async function updatePhoto(
  slug: string,
  id: string,
  change: { caption?: string; move?: -1 | 1 },
): Promise<GalleryResult> {
  const access = await galleryAccess(slug)
  if (!access || !z.uuid().safeParse(id).success) return { ok: false, error: 'forbidden' }
  const { supabase, event } = access
  if (change.caption !== undefined) {
    const caption = change.caption.trim().slice(0, 200) || null
    await supabase.from('event_photos').update({ caption }).eq('id', id).eq('event_id', event.id)
  }
  if (change.move) {
    const { data: photos } = await supabase
      .from('event_photos')
      .select('id')
      .eq('event_id', event.id)
      .order('sort')
      .order('created_at')
    const ids = (photos ?? []).map((p) => p.id)
    const i = ids.indexOf(id)
    const j = i + change.move
    if (i >= 0 && j >= 0 && j < ids.length) {
      ;[ids[i], ids[j]] = [ids[j]!, ids[i]!]
      for (const [sort, pid] of ids.entries()) {
        await supabase.from('event_photos').update({ sort }).eq('id', pid)
      }
    }
  }
  updateTag(photosTag(slug))
  refresh()
  return { ok: true }
}

export async function removePhoto(slug: string, id: string): Promise<GalleryResult> {
  const access = await galleryAccess(slug)
  if (!access || !z.uuid().safeParse(id).success) return { ok: false, error: 'forbidden' }
  const { data: photo } = await access.supabase
    .from('event_photos')
    .delete()
    .eq('id', id)
    .eq('event_id', access.event.id)
    .select('path')
    .maybeSingle()
  if (photo) await createAdminClient().storage.from(BUCKET).remove([photo.path])
  updateTag(photosTag(slug))
  refresh()
  return { ok: true }
}
