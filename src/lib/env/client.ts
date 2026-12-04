import { z } from 'zod'

import { normalizeSupabaseUrl } from './normalize'

/**
 * Variáveis públicas (expostas ao browser). Têm de ser referenciadas literalmente
 * (`process.env.NEXT_PUBLIC_X`) para o Next.js as substituir no build.
 */
const clientSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .trim()
    .transform((v) => v.replace(/\/+$/, ''))
    .pipe(z.url()),
  /** Domínio raiz dos convites, sem protocolo. Ex.: `rsvpstudio.app` ou `localhost:3000`. */
  NEXT_PUBLIC_ROOT_DOMAIN: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9.-]+(:\d+)?$/, 'Só o host (sem protocolo nem caminho)'),
  // Tolera espaços e caminhos colados por engano (ex.: `…supabase.co/rest/v1/`).
  NEXT_PUBLIC_SUPABASE_URL: z.string().trim().pipe(z.url()).transform(normalizeSupabaseUrl),
  /** Chave pública do Supabase: `sb_publishable_…` (nova) ou a chave `anon` (legada). */
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().trim().min(20),
})

export type ClientEnv = z.infer<typeof clientSchema>

function parseClientEnv(): ClientEnv {
  const parsed = clientSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_ROOT_DOMAIN: process.env.NEXT_PUBLIC_ROOT_DOMAIN,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  })
  if (!parsed.success) {
    throw new Error(
      `Variáveis de ambiente públicas inválidas ou em falta (ver .env.example):\n${z.prettifyError(parsed.error)}`,
    )
  }
  return parsed.data
}

export const clientEnv = parseClientEnv()
