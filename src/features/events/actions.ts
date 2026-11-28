'use server'

import { cookies, headers } from 'next/headers'
import { z } from 'zod'

import { rateLimit } from '@/lib/rate-limit'

import { sealPassword, UNLOCK_COOKIE_MAX_AGE, unlockCookieName } from './password'
import { getUnlockedEvent } from './public'

export type UnlockState = { error?: 'invalid' | 'rate_limited' }

const inputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,63}$/),
  password: z.string().min(1).max(200),
})

/** Valida a password de um convite e guarda o acesso num cookie encriptado. */
export async function unlockInvite(_prev: UnlockState, formData: FormData): Promise<UnlockState> {
  const input = inputSchema.safeParse({
    slug: formData.get('slug'),
    password: formData.get('password'),
  })
  if (!input.success) return { error: 'invalid' }
  const { slug, password } = input.data

  const h = await headers()
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  if (!rateLimit(`unlock:${slug}:${ip}`, 8, 60_000).ok) return { error: 'rate_limited' }

  const event = await getUnlockedEvent(slug, password)
  if (!event) return { error: 'invalid' }

  const isHttps = (h.get('x-forwarded-proto') ?? '').startsWith('https')
  ;(await cookies()).set(unlockCookieName(slug), sealPassword(slug, password), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: UNLOCK_COOKIE_MAX_AGE,
  })
  return {}
}
