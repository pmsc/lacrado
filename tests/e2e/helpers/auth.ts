import { expect, type Page } from '@playwright/test'

/** Mailpit do Supabase local (captura os emails enviados pelo Auth). */
const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'

/** Só corre os testes com base de dados quando o Supabase local está ligado. */
export const hasSupabase = process.env.E2E_SUPABASE === '1'

type MailpitMessage = { ID: string; Created: string; Subject: string; To: { Address: string }[] }

/** Assunto do email de login (supabase/config.jsonc); a caixa também recebe os emails da app. */
const LOGIN_SUBJECT = 'O seu acesso ao RSVP Studio'

/** Espera pelo email de login mais recente para `email`, enviado depois de `since`. */
export async function waitForLoginEmail(email: string, since: Date) {
  let found: MailpitMessage | undefined
  await expect
    .poll(
      async () => {
        const res = await fetch(
          `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
        )
        const body = (await res.json()) as { messages: MailpitMessage[] }
        found = body.messages
          .filter((m) => m.Subject === LOGIN_SUBJECT)
          .filter((m) => new Date(m.Created).getTime() >= since.getTime() - 1000)
          .sort((a, b) => b.Created.localeCompare(a.Created))[0]
        return Boolean(found)
      },
      { timeout: 15_000, message: `email de login para ${email}` },
    )
    .toBe(true)

  const res = await fetch(`${MAILPIT_URL}/api/v1/message/${found!.ID}`)
  const message = (await res.json()) as { Text: string; HTML: string }
  const code = message.Text.match(/\b(\d{6})\b/)?.[1] ?? message.HTML.match(/>\s*(\d{6})\s*</)?.[1]
  const link = message.HTML.match(/href="([^"]*\/auth\/confirm\?[^"]+)"/)?.[1]?.replaceAll(
    '&amp;',
    '&',
  )
  return { code, link }
}

/** Faz login com o código de 6 dígitos a partir de uma página de login já aberta. */
export async function loginWithCode(page: Page, email: string) {
  const since = new Date()
  await page.getByLabel('Email').fill(email)
  await page.getByRole('button', { name: 'Receber código de acesso' }).click()
  await expect(page.getByRole('status')).toContainText('código de 6 dígitos')
  const { code } = await waitForLoginEmail(email, since)
  expect(code, 'código no email').toMatch(/^\d{6}$/)
  await page.getByLabel('Código de 6 dígitos').fill(code!)
  await page.getByRole('button', { name: 'Entrar' }).click()
}
