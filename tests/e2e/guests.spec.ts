import { expect, test } from '@playwright/test'

import { hasSupabase, loginWithCode } from './helpers/auth'

/**
 * Aceitação da Fase 7, no convite Exclusivo `rsvp-exclusivo` do seed (só usado aqui):
 * o anfitrião importa a lista de convidados (CSV) → cada convidado tem link pessoal →
 * o convidado abre (cumprimento, nome pré-preenchido) e responde → o anfitrião vê quem
 * abriu e quem respondeu, envia lembretes a quem falta e junta fotos à galeria, que
 * aparecem no convite.
 */
test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')
test.describe.configure({ mode: 'serial' })

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'
const HOST = 'anfitriao-e2e@lacrado.test'
const ADMIN = '/c/rsvp-exclusivo/admin'
const RUN = String(Date.now()).slice(-6)
const ANA = `Ana Pinto ${RUN}`
const RUI = `Rui Costa ${RUN}`
const RUI_EMAIL = `rui-${RUN}@example.com`

let anaLink = ''

test('o anfitrião importa a lista e cada convidado tem link pessoal', async ({ page }) => {
  await page.goto(ADMIN)
  await loginWithCode(page, HOST)
  await expect(page.getByTestId('admin-event-title')).toHaveText('Casamento Exclusivo (e2e)')

  await page.getByText('Importar lista (CSV)').click()
  await page
    .getByLabel('Ou cole o conteúdo')
    .fill(
      `Nome;Email;Grupo;Pessoas\n${ANA};ana-${RUN}@example.com;Família;2\n${RUI};${RUI_EMAIL};Amigos;1\n;sem-nome@example.com;;1`,
    )
  await page.getByRole('button', { name: 'Importar' }).click()
  await expect(page.getByTestId('import-result')).toHaveText(
    '2 convidados importados. Linhas ignoradas: 4',
  )

  const ana = page.getByTestId('guest-row').filter({ hasText: ANA })
  await expect(ana.getByTestId('guest-status')).toHaveText('Sem resposta')
  await expect(ana.getByTestId('guest-opened')).toHaveText('—')
  await expect(ana).toContainText('Família')
  anaLink = (await ana.getByRole('button', { name: 'Copiar link' }).getAttribute('data-link')) ?? ''
  expect(anaLink).toMatch(/\/c\/rsvp-exclusivo\/\?g=[0-9a-f]{32}$/)
  await expect(ana.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute(
    'href',
    /wa\.me\/\?text=.*%3Fg%3D/,
  )
})

test('o convidado abre o link pessoal e responde', async ({ page }) => {
  await page.goto(anaLink)
  await expect(page.getByTestId('guest-greeting')).toHaveText(`Olá, ${ANA}!`)
  const form = page.locator('#rsvp')
  await expect(form.getByLabel('Nome')).toHaveValue(ANA)
  await form.getByText('Sim, vou').click()
  // Mais pessoas do que o convite permite (2) → recusado.
  await form.getByLabel(/Número de pessoas/).fill('3')
  await form.getByLabel(/Aceito que os anfitriões/).check()
  await page.waitForTimeout(3_200)
  await form.getByRole('button', { name: 'Enviar resposta' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'superior ao previsto' })).toBeVisible()
  await form.getByLabel(/Número de pessoas/).fill('2')
  await form.getByRole('button', { name: 'Enviar resposta' }).click()
  await expect(page.getByText('RSVP enviado.')).toBeVisible()

  // Ao voltar pelo mesmo link: já respondeu.
  await page.goto(anaLink)
  await expect(page.getByTestId('guest-responded')).toBeVisible()
})

test('o anfitrião vê quem abriu e respondeu, e envia lembretes a quem falta', async ({ page }) => {
  await page.goto(ADMIN)
  await loginWithCode(page, HOST)
  const ana = page.getByTestId('guest-row').filter({ hasText: ANA })
  await expect(ana.getByTestId('guest-status')).toHaveText('Vai · 2')
  await expect(ana.getByTestId('guest-opened')).toContainText('2 vezes')
  await expect(page.getByTestId('stat-no-reply')).toHaveText('1')
  await expect(page.getByTestId('stat-views-total')).not.toHaveText('0')

  // Lembretes: só o Rui (sem resposta e com email).
  await page.getByRole('button', { name: 'Enviar lembretes agora' }).click()
  await expect(page.getByText('1 lembrete enviado.')).toBeVisible()
  let mail: { Text: string } | null = null
  await expect
    .poll(
      async () => {
        const res = await fetch(
          `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${RUI_EMAIL}`)}`,
        )
        const body = (await res.json()) as { messages: { ID: string; Subject: string }[] }
        const found = body.messages.find((m) => m.Subject.startsWith('Lembrete'))
        if (found) mail = await (await fetch(`${MAILPIT_URL}/api/v1/message/${found.ID}`)).json()
        return Boolean(found)
      },
      { timeout: 15_000, message: 'lembrete ao Rui' },
    )
    .toBe(true)
  expect(mail!.Text).toMatch(/\/c\/rsvp-exclusivo\/\?g=[0-9a-f]{32}/)
  await expect(page.getByTestId('guest-row').filter({ hasText: RUI })).toContainText('Lembrete:')
})

test('fotos da galeria aparecem no convite', async ({ page, browser }) => {
  await page.goto(ADMIN)
  await loginWithCode(page, HOST)
  await page.getByLabel('Adicionar fotografias').setInputFiles('tests/e2e/fixtures/capa.png')
  await expect(page.getByTestId('gallery-photo')).toHaveCount(1, { timeout: 15_000 })

  const guest = await browser.newPage()
  await guest.goto('/c/rsvp-exclusivo')
  await expect(guest.getByRole('heading', { name: 'Memórias' })).toBeAttached()
  await expect(guest.getByTestId('memories').locator('img')).toHaveCount(1)
  await guest.close()

  page.once('dialog', (d) => d.accept())
  await page.getByTestId('gallery-photo').getByRole('button', { name: 'Remover' }).click()
  await expect(page.getByTestId('gallery-photo')).toHaveCount(0)
})
