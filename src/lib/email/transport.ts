import 'server-only'

import { serverEnv } from '@/lib/env/server'

/**
 * Envio de emails. Por ordem:
 *  1. Resend (API HTTP) se houver RESEND_API_KEY e EMAIL_FROM — produção;
 *  2. SMTP_URL (Mailpit do Supabase local) — desenvolvimento e CI;
 *  3. sem configuração: não envia e regista no log (a app funciona na mesma).
 */
export type Mail = {
  to: string | string[]
  subject: string
  html: string
  text: string
  replyTo?: string
}

export type SendResult = 'sent' | 'skipped' | 'failed'

const DEV_FROM = 'RSVP Studio <convites@lacrado.test>'

export function emailConfigured() {
  const env = serverEnv()
  return Boolean((env.RESEND_API_KEY && env.EMAIL_FROM) || env.SMTP_URL)
}

export async function sendMail(mail: Mail): Promise<SendResult> {
  const env = serverEnv()
  const to = Array.isArray(mail.to) ? mail.to : [mail.to]
  if (to.length === 0) return 'skipped'

  try {
    if (env.RESEND_API_KEY && env.EMAIL_FROM) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM,
          to,
          subject: mail.subject,
          html: mail.html,
          text: mail.text,
          ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      })
      if (!res.ok) {
        console.error(`[email] Resend respondeu ${res.status}: ${await res.text()}`)
        return 'failed'
      }
      return 'sent'
    }

    if (env.SMTP_URL) {
      const { createTransport } = await import('nodemailer')
      await createTransport(env.SMTP_URL).sendMail({
        from: env.EMAIL_FROM ?? DEV_FROM,
        to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        replyTo: mail.replyTo,
      })
      return 'sent'
    }
  } catch (error) {
    console.error('[email] falhou o envio', error)
    return 'failed'
  }

  console.info(
    `[email] sem configuração de envio — não enviado: "${mail.subject}" → ${to.length} destinatário(s)`,
  )
  return 'skipped'
}
