import 'server-only'

import { z } from 'zod'

const optional = z
  .string()
  .optional()
  .transform((v) => (v === '' ? undefined : v))

/**
 * Variáveis só do servidor. Nunca importar este módulo em Client Components
 * (o `server-only` faz o build falhar se isso acontecer).
 *
 * As que ainda não são usadas nesta fase ficam opcionais; passam a obrigatórias
 * na fase em que a funcionalidade correspondente entra.
 */
const serverSchema = z.object({
  /** Chave secreta do Supabase: `sb_secret_…` (nova) ou `service_role` (legada). */
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  /** Chave dos cookies de acesso a convites com password (opcional; ver features/events/password.ts). */
  SITE_COOKIE_SECRET: optional.pipe(z.string().min(32).optional()),
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  /** Só desenvolvimento/CI: SMTP de teste (Mailpit do Supabase local), ex. smtp://127.0.0.1:54325 */
  SMTP_URL: optional.pipe(z.url().optional()),
  /** Protege /api/cron/* (a Vercel envia-o como Bearer nas tarefas agendadas). */
  CRON_SECRET: optional.pipe(z.string().min(16).optional()),
  OWNER_EMAIL: optional.pipe(z.email().optional()),
  /** Vercel Domains API (Fase 6): token com acesso ao projeto. Sem ele o Studio só mostra instruções. */
  VERCEL_API_TOKEN: optional,
  /** Base da API (por defeito https://api.vercel.com); nos testes aponta para o mock local. */
  VERCEL_API_URL: optional.pipe(z.url().optional()),
  VERCEL_PROJECT_ID: optional,
  VERCEL_TEAM_ID: optional,
  TURNSTILE_SITE_KEY: optional,
  TURNSTILE_SECRET_KEY: optional,
})

export type ServerEnv = z.infer<typeof serverSchema>

let cached: ServerEnv | undefined

/** Lido de forma preguiçosa, para não exigir secrets em páginas que não os usam. */
export function serverEnv(): ServerEnv {
  if (cached) return cached
  const parsed = serverSchema.safeParse(process.env)
  if (!parsed.success) {
    throw new Error(
      `Variáveis de ambiente do servidor inválidas ou em falta (ver .env.example):\n${z.prettifyError(parsed.error)}`,
    )
  }
  cached = parsed.data
  return cached
}
