import 'server-only'

import { serverEnv } from '@/lib/env/server'

import {
  HONEYPOT_FIELD_NAME,
  STARTED_FIELD_NAME,
  TURNSTILE_FIELD_NAME,
} from '@/features/forms/spam-fields'

import { rateLimit } from './rate-limit'

/**
 * Anti-spam dos formulários públicos, em camadas:
 *  - campo-armadilha (`website`), escondido das pessoas: se vier preenchido é um bot;
 *  - tempo mínimo entre abrir e enviar o formulário (`started`, posto pelo browser);
 *  - limite de envios por IP e convite;
 *  - Cloudflare Turnstile, só quando TURNSTILE_SECRET_KEY estiver definida.
 */
const MIN_FILL_MS = 3_000
const MAX_FILL_MS = 24 * 60 * 60 * 1000

export type SpamVerdict = 'ok' | 'bot' | 'too_fast' | 'rate_limited' | 'captcha'

export function clientIp(headers: Headers) {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'local'
  )
}

export async function checkSpam(
  formData: FormData,
  opts: { key: string; ip: string; limit?: number; windowMs?: number; now?: number },
): Promise<SpamVerdict> {
  const now = opts.now ?? Date.now()
  if (String(formData.get(HONEYPOT_FIELD_NAME) ?? '').trim() !== '') return 'bot'

  const started = Number(formData.get(STARTED_FIELD_NAME))
  if (!Number.isFinite(started) || now - started < MIN_FILL_MS || now - started > MAX_FILL_MS) {
    return 'too_fast'
  }

  if (
    !rateLimit(`${opts.key}:${opts.ip}`, opts.limit ?? 10, opts.windowMs ?? 10 * 60_000, now).ok
  ) {
    return 'rate_limited'
  }

  const secret = serverEnv().TURNSTILE_SECRET_KEY
  if (secret) {
    const token = String(formData.get(TURNSTILE_FIELD_NAME) ?? '')
    if (!token || !(await verifyTurnstile(secret, token, opts.ip))) return 'captcha'
  }
  return 'ok'
}

async function verifyTurnstile(secret: string, token: string, ip: string) {
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip !== 'local') body.set('remoteip', ip)
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(5_000),
    })
    const json = (await res.json()) as { success?: boolean }
    return json.success === true
  } catch (error) {
    console.error('[turnstile] falhou a verificação', error)
    return false
  }
}

/** Chave pública do Turnstile (o widget só aparece se existir). */
export function turnstileSiteKey() {
  return serverEnv().TURNSTILE_SITE_KEY ?? null
}
