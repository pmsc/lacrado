'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

/** Link do convite (copiar) e código QR (SVG gerado no servidor) para partilhar. */
export function SharePanel({ url, qrSvg, slug }: { url: string; qrSvg: string; slug: string }) {
  const t = useTranslations('admin.share')
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div
        role="img"
        aria-label={t('qr')}
        className="size-36 shrink-0 rounded-md border bg-white p-2"
        // SVG produzido pela biblioteca qrcode a partir do URL do convite (sem conteúdo do utilizador).
        dangerouslySetInnerHTML={{ __html: qrSvg }}
      />
      <div className="flex min-w-0 flex-col gap-3">
        <code className="truncate rounded-md bg-muted px-3 py-2 text-sm" data-testid="invite-url">
          {url}
        </code>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(url)
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
              } catch {}
            }}
          >
            <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
          </Button>
          <Button asChild variant="outline">
            <a
              href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
              download={`convite-${slug}-qr.svg`}
            >
              {t('downloadQr')}
            </a>
          </Button>
        </div>
      </div>
    </div>
  )
}
