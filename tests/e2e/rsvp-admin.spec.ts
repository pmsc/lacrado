import ExcelJS from 'exceljs'
import { devices, expect, test, type Page } from '@playwright/test'

import { hasSupabase, loginWithCode } from './helpers/auth'

/**
 * Aceitação da Fase 3: o convidado responde → o anfitrião vê, edita e exporta.
 * Convite `rsvp-teste` do seed (só usado aqui), anfitrião e leitor próprios.
 */
test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')
test.describe.configure({ mode: 'serial' })

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'
const HOST = 'anfitriao-e2e@lacrado.test'
const VIEWER = 'leitor-e2e@lacrado.test'
const GUEST_EMAIL = `convidado-${Date.now()}@example.com`
const { defaultBrowserType: _ignored, ...iPhone } = devices['iPhone 13']

let editUrl = ''

async function mailTo(address: string, subject: RegExp) {
  let found: { ID: string; Subject: string } | undefined
  await expect
    .poll(
      async () => {
        const res = await fetch(
          `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${address}`)}`,
        )
        const body = (await res.json()) as { messages: { ID: string; Subject: string }[] }
        found = body.messages.find((m) => subject.test(m.Subject))
        return Boolean(found)
      },
      { timeout: 15_000, message: `email "${subject}" para ${address}` },
    )
    .toBe(true)
  const res = await fetch(`${MAILPIT_URL}/api/v1/message/${found!.ID}`)
  return (await res.json()) as { Subject: string; Text: string; HTML: string }
}

/** O anti-spam exige uns segundos entre abrir o formulário e enviar. */
async function waitAntiSpam(page: Page) {
  await page.waitForTimeout(3_200)
}

test.describe('convidado (telemóvel)', () => {
  test.use(iPhone)

  test('envio rápido demais é travado pelo anti-spam', async ({ page }) => {
    await page.goto('/c/rsvp-teste')
    await page.getByLabel('Nome').fill('Bot Apressado')
    await page.getByText('Não posso ir').click()
    await page.getByLabel(/Aceito que os anfitriões/).check()
    await page.getByRole('button', { name: 'Enviar resposta' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Aguarde uns segundos' })).toBeVisible()
  })

  test('responde ao RSVP, recebe o email e altera a resposta pelo link', async ({ page }) => {
    await page.goto('/c/rsvp-teste')
    const form = page.locator('#rsvp')
    await form.getByLabel('Nome').fill('Marta Convidada')
    await form.getByLabel(/^Email/).fill(GUEST_EMAIL)
    await form.getByText('Sim, vou').click()
    await form.getByLabel(/Número de pessoas/).fill('2')
    await form.getByText('Peixe').click()
    await form.getByLabel(/Alergias/).fill('Sem lactose')
    await form.getByLabel(/Aceito que os anfitriões/).check()
    await waitAntiSpam(page)
    await form.getByRole('button', { name: 'Enviar resposta' }).click()
    await expect(page.getByText('Está lacrado.')).toBeVisible()
    editUrl =
      (await page.getByRole('link', { name: 'Alterar a resposta' }).getAttribute('href')) ?? ''
    expect(editUrl).toMatch(/\/c\/rsvp-teste\/resposta\/[\w-]{40,}$/)

    // Emails: confirmação ao convidado (com o link) e aviso ao anfitrião.
    const confirmation = await mailTo(GUEST_EMAIL, /^Está lacrado/)
    expect(confirmation.Text).toContain(editUrl)
    expect(confirmation.Text).toContain('Sem lactose')
    const notice = await mailTo(HOST, /^Nova resposta: Marta Convidada/)
    expect(notice.Text).toContain('/c/rsvp-teste/admin')

    // Alterar pelo link mágico.
    await page.goto(editUrl)
    await expect(page.getByRole('heading', { name: 'Alterar a resposta' })).toBeVisible()
    await expect(page.getByLabel(/Número de pessoas/)).toHaveValue('2')
    await page.getByLabel(/Número de pessoas/).fill('3')
    await waitAntiSpam(page)
    await page.getByRole('button', { name: 'Guardar alterações' }).click()
    await expect(page.getByText('Resposta atualizada')).toBeVisible()
  })

  test('link de edição inválido e respostas fechadas', async ({ page }) => {
    await page.goto('/c/rsvp-teste/resposta/token-que-nao-existe-0123456789')
    await expect(page.getByText('Este link já não é válido')).toBeVisible()
    await page.goto('/c/rsvp-fechado')
    await expect(page.getByText('As respostas já fecharam.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Enviar resposta' })).toHaveCount(0)
  })
})

test.describe('anfitrião', () => {
  test('vê a resposta e o resumo, edita, apaga e exporta', async ({ page }) => {
    await page.goto('/c/rsvp-teste/admin')
    await loginWithCode(page, HOST)
    await expect(page.getByTestId('admin-event-title')).toHaveText('Casamento de teste (e2e)')

    const row = page.getByTestId('response-row').filter({ hasText: 'Marta Convidada' })
    await expect(row).toContainText('3') // pessoas, já com a alteração do convidado
    await expect(row).toContainText('Sem lactose')
    await expect(page.getByTestId('stat-yes')).toHaveText('2')
    await expect(page.getByTestId('stat-people')).toHaveText('4')

    // Pesquisa e filtro.
    await page.getByLabel('Pesquisar').fill('marta')
    await expect(page.getByTestId('response-row')).toHaveCount(1)
    await page.getByLabel('Pesquisar').fill('')
    await page.getByRole('combobox', { name: 'Opção de menu' }).selectOption('meat')
    await expect(page.getByTestId('response-row')).toHaveCount(1)
    await expect(page.getByTestId('response-row')).toContainText('Convidada Antiga')
    await page.getByRole('combobox', { name: 'Opção de menu' }).selectOption('')

    // Editar a resposta da convidada.
    await row.getByRole('button', { name: 'Editar' }).click()
    const dialog = page.getByRole('dialog', { name: 'Editar resposta' })
    await dialog.getByText('Vegetariano').click()
    await dialog.getByRole('button', { name: 'Guardar' }).click()
    await expect(dialog).toBeHidden()
    await expect(row).toContainText('Vegetariano')

    // Adicionar uma resposta recebida por telefone.
    await page.getByRole('button', { name: 'Adicionar resposta' }).click()
    const add = page.getByRole('dialog', { name: 'Adicionar resposta' })
    await add.getByLabel('Nome').fill('Tio por Telefone')
    await add.getByText('Não posso ir').click()
    await add.getByRole('button', { name: 'Guardar' }).click()
    await expect(add).toBeHidden()
    await expect(
      page.getByTestId('response-row').filter({ hasText: 'Tio por Telefone' }),
    ).toContainText('Anfitrião')

    // Apagar (com confirmação).
    await page
      .getByTestId('response-row')
      .filter({ hasText: 'Convidada Antiga' })
      .getByRole('button', { name: 'Apagar' })
      .click()
    await page
      .getByRole('dialog', { name: 'Apagar resposta?' })
      .getByRole('button', { name: 'Apagar' })
      .click()
    await expect(
      page.getByTestId('response-row').filter({ hasText: 'Convidada Antiga' }),
    ).toHaveCount(0)
    await expect(page.getByTestId('response-row')).toHaveCount(2)

    // Exportar Excel com um filtro ativo (só quem vai).
    await page.getByRole('combobox', { name: 'Presença' }).selectOption('yes')
    await expect(page.getByTestId('response-row')).toHaveCount(1)
    const xlsxDownload = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Exportar Excel' }).click()
    const xlsx = await xlsxDownload
    expect(xlsx.suggestedFilename()).toMatch(/^respostas-rsvp-teste-.*\.xlsx$/)
    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.readFile(await xlsx.path())
    const sheet = workbook.getWorksheet('Respostas')!
    expect(sheet.rowCount).toBe(2) // cabeçalho + 1 linha filtrada
    expect(JSON.stringify(sheet.getRow(2).values)).toContain('Marta Convidada')

    // Exportar PDF.
    const pdfDownload = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Exportar PDF' }).click()
    const pdf = await pdfDownload
    expect(pdf.suggestedFilename()).toMatch(/\.pdf$/)

    // Partilha: link e QR.
    await expect(page.getByTestId('invite-url')).toHaveText(/\/c\/rsvp-teste$/)
    await expect(page.getByRole('img', { name: 'Código QR do convite' })).toBeVisible()
  })

  test('o leitor vê as respostas mas não as altera', async ({ page }) => {
    await page.goto('/c/rsvp-teste/admin')
    await loginWithCode(page, VIEWER)
    await expect(page.getByTestId('response-row').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Editar' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Adicionar resposta' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Guardar preferências' })).toHaveCount(0)
  })
})
