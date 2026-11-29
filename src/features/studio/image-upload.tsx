'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useId, useState } from 'react'

import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

const MAX_BYTES = 10 * 1024 * 1024
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/gif'

/**
 * Carrega uma imagem para o bucket `event-media` (só o owner pode, pelas policies do
 * Storage) e devolve o URL público. Caminho: events/<convite>/<uuid>.<ext>.
 */
export async function uploadEventImage(eventId: string, file: File) {
  if (file.size > MAX_BYTES) throw new Error('too_big')
  const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
  const path = `events/${eventId}/${crypto.randomUUID()}.${ext}`
  const supabase = createClient()
  const { error } = await supabase.storage
    .from('event-media')
    .upload(path, file, { cacheControl: '31536000', contentType: file.type, upsert: false })
  if (error) throw error
  return supabase.storage.from('event-media').getPublicUrl(path).data.publicUrl
}

export function ImageUpload({
  eventId,
  value,
  onChange,
  label,
}: {
  eventId: string
  value: string
  onChange: (url: string) => void
  label: string
}) {
  const t = useTranslations('studio.fields')
  const id = useId()
  const [state, setState] = useState<'idle' | 'uploading' | 'error' | 'too_big'>('idle')

  return (
    <div className="grid gap-2">
      {value ? (
        <div className="flex items-center gap-3">
          <Image
            src={value}
            alt=""
            width={96}
            height={96}
            unoptimized
            className="size-24 rounded-md border object-cover"
          />
          <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>
            {t('removeImage')}
          </Button>
        </div>
      ) : null}
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="file"
        accept={ACCEPT}
        className="text-sm file:mr-3 file:rounded-md file:border file:bg-background file:px-3 file:py-1.5 file:text-sm"
        disabled={state === 'uploading'}
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          setState('uploading')
          try {
            onChange(await uploadEventImage(eventId, file))
            setState('idle')
          } catch (error) {
            setState(error instanceof Error && error.message === 'too_big' ? 'too_big' : 'error')
          }
        }}
      />
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {state === 'uploading'
          ? t('uploading')
          : state === 'too_big'
            ? t('tooBig')
            : state === 'error'
              ? t('uploadError')
              : t('imageHelp')}
      </p>
    </div>
  )
}
