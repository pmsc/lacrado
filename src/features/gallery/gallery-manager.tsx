'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

import { addPhoto, createPhotoUpload, removePhoto, updatePhoto } from './actions'
import { MAX_PHOTO_BYTES, PHOTO_TYPES } from './constants'

export type ManagedPhoto = { id: string; url: string; caption: string | null }

/** Galeria pós-evento: carregar, legendar, ordenar e remover fotos (anfitrião e Studio). */
export function GalleryManager({ slug, photos }: { slug: string; photos: ManagedPhoto[] }) {
  const t = useTranslations('admin.gallery')
  const [pending, start] = useTransition()
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function upload(files: File[]) {
    const supabase = createClient()
    setMessage(null)
    let failed = 0
    setProgress({ done: 0, total: files.length })
    for (const [i, file] of files.entries()) {
      if (!(PHOTO_TYPES as readonly string[]).includes(file.type) || file.size > MAX_PHOTO_BYTES) {
        failed++
        continue
      }
      const ticket = await createPhotoUpload(slug, file.type, file.size)
      if (!ticket.ok || !ticket.path || !ticket.token) {
        failed++
        continue
      }
      const { error } = await supabase.storage
        .from('event-media')
        .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type })
      if (error || !(await addPhoto(slug, ticket.path)).ok) failed++
      setProgress({ done: i + 1, total: files.length })
    }
    setProgress(null)
    if (failed) setMessage(t('uploadFailed', { count: failed }))
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted-foreground">{t('help')}</p>
      <label className="grid w-fit gap-1 text-sm font-medium">
        {t('add')}
        <input
          type="file"
          accept={PHOTO_TYPES.join(',')}
          multiple
          disabled={pending || progress !== null}
          className="text-sm file:mr-3 file:rounded-md file:border file:bg-card file:px-3 file:py-1.5"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) start(() => upload(files))
          }}
        />
      </label>
      {progress ? (
        <p role="status" className="text-sm">
          {t('uploading', { done: progress.done, total: progress.total })}
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      ) : null}
      {photos.length === 0 ? <p className="text-sm text-muted-foreground">{t('empty')}</p> : null}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <li
            key={p.id}
            className="grid gap-2 rounded-lg border bg-card p-2"
            data-testid="gallery-photo"
          >
            <Image
              src={p.url}
              alt={p.caption ?? ''}
              width={300}
              height={300}
              sizes="200px"
              className="aspect-square w-full rounded object-cover"
            />
            <input
              defaultValue={p.caption ?? ''}
              placeholder={t('caption')}
              aria-label={t('caption')}
              maxLength={200}
              className="w-full rounded border bg-background px-2 py-1 text-sm"
              onBlur={(e) => {
                if (e.target.value !== (p.caption ?? '')) {
                  const caption = e.target.value
                  start(async () => void (await updatePhoto(slug, p.id, { caption })))
                }
              }}
            />
            <div className="flex items-center justify-between gap-1">
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={t('moveUp')}
                  disabled={pending || i === 0}
                  onClick={() =>
                    start(async () => void (await updatePhoto(slug, p.id, { move: -1 })))
                  }
                >
                  ←
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={t('moveDown')}
                  disabled={pending || i === photos.length - 1}
                  onClick={() =>
                    start(async () => void (await updatePhoto(slug, p.id, { move: 1 })))
                  }
                >
                  →
                </Button>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  if (window.confirm(t('removeConfirm')))
                    start(async () => void (await removePhoto(slug, p.id)))
                }}
              >
                {t('remove')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
