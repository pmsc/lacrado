'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

/** Mostra um link de acesso gerado, para copiar e enviar ao cliente. */
export function AccessLinkBox({ link, emailed }: { link: string; emailed: boolean }) {
  const t = useTranslations('studio.clients')
  const [copied, setCopied] = useState(false)
  return (
    <div
      role="status"
      className="grid gap-2 rounded-md border border-primary/40 bg-card p-3 text-sm"
    >
      <p>{t('inviteLink')}</p>
      <code className="block truncate rounded bg-muted px-2 py-1 text-xs" data-testid="access-link">
        {link}
      </code>
      <div className="flex items-center gap-3">
        <Button
          type="button"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link)
              setCopied(true)
            } catch {}
          }}
        >
          {copied ? t('copied') : t('copy')}
        </Button>
        {emailed ? <span className="text-xs text-muted-foreground">{t('emailSent')}</span> : null}
      </div>
    </div>
  )
}
