import 'server-only'

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto'

import { serverEnv } from '@/lib/env/server'

/**
 * Cookie de acesso a convites com password. Guarda a password do convite
 * ENCRIPTADA (AES-256-GCM): o servidor volta a validá-la na BD em cada visita,
 * por isso mudar a password no Studio invalida logo os acessos antigos.
 *
 * Chave: SITE_COOKIE_SECRET; se não estiver definida, é derivada (HKDF) da chave
 * secreta do Supabase, para não obrigar a configurar mais uma variável.
 */

export const UNLOCK_COOKIE_MAX_AGE = 60 * 60 * 24 * 30 // 30 dias

export function unlockCookieName(slug: string) {
  return `lacrado_acesso_${slug}`
}

function key() {
  const env = serverEnv()
  const secret = env.SITE_COOKIE_SECRET ?? env.SUPABASE_SERVICE_ROLE_KEY
  return Buffer.from(hkdfSync('sha256', secret, 'lacrado', 'site-unlock-cookie', 32))
}

export function sealPassword(slug: string, password: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(Buffer.from(slug))
  const data = Buffer.concat([cipher.update(password, 'utf8'), cipher.final()])
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url')).join('.')
}

export function openPassword(slug: string, value: string | undefined) {
  if (!value) return null
  try {
    const [iv, tag, data] = value.split('.').map((p) => Buffer.from(p, 'base64url'))
    if (!iv || !tag || !data) return null
    const decipher = createDecipheriv('aes-256-gcm', key(), iv)
    decipher.setAAD(Buffer.from(slug))
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}
