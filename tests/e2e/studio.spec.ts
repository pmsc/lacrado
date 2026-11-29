import { expect, test } from '@playwright/test'

import { hasSupabase, loginWithCode } from './helpers/auth'

/**
 * Aceitação da Fase 4: "crio um convite de Workshop do zero, sem tocar em código, e
 * publico-o". Também: convidado inscreve-se e o cliente convidado entra no admin.
 */
test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')
test.describe.configure({ mode: 'serial' })

const OWNER = 'owner@lacrado.test'
const RUN = String(Date.now()).slice(-6)
const TITLE = `Workshop de cerâmica ${RUN}`
const SLUG = `workshop-de-ceramica-${RUN}`
const CLIENT = `cliente-studio-${RUN}@example.com`

test('o owner cria, preenche e publica um Workshop; o cliente convidado vê as inscrições', async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000)
  await page.goto('/studio/convites/novo')
  await loginWithCode(page, OWNER)
  await expect(page.getByRole('heading', { name: 'Novo convite' })).toBeVisible()

  // 1–2. Tipo e dados básicos → rascunho.
  await page.getByText('Workshop', { exact: true }).click()
  await page.getByLabel('Nome interno').fill(TITLE)
  await expect(page.getByLabel('Endereço')).toHaveValue(SLUG)
  await expect(page.getByText('Disponível.')).toBeVisible()
  await page.getByLabel('Data e hora do evento').fill('2027-05-08T10:00')
  await page.getByRole('button', { name: 'Criar rascunho' }).click()
  await expect(page.getByTestId('editor-title')).toHaveText(TITLE)
  await expect(page.getByTestId('studio-preview')).toBeVisible()

  // 3. Detalhes (gravação automática).
  await page
    .getByRole('textbox', { name: 'Título do workshop' })
    .fill('Cerâmica para principiantes')
  const trainers = page.getByRole('group', { name: 'Formador(es)' })
  await trainers.getByRole('button', { name: 'Adicionar' }).click()
  await trainers.getByRole('textbox', { name: 'Nome' }).fill('Leonor Barro')
  const venue = page.getByRole('group', { name: 'Local' })
  await venue.getByLabel('Nome do local').fill('Atelier da Ribeira')
  await venue.getByLabel('Morada').fill('Rua da Ribeira, 10, Porto')
  await page.getByRole('textbox', { name: 'Preço' }).fill('45 €')
  await page.getByLabel('Imagem de capa').setInputFiles('tests/e2e/fixtures/capa.png')
  await expect(page.getByRole('button', { name: 'Remover' }).first()).toBeVisible()
  await expect(page.getByTestId('save-status')).toHaveText('Guardado', { timeout: 15_000 })

  // 4. Formulário: pergunta nova.
  await page.getByRole('tab', { name: 'Formulários' }).click()
  await page.getByRole('button', { name: 'Adicionar campo' }).click()
  const newField = page.getByTestId('schema-field').last()
  await newField.getByLabel('Pergunta (PT)').fill('Traz avental?')
  await newField.getByLabel('Tipo de resposta').selectOption('checkbox')
  await expect(page.getByTestId('save-status')).toHaveText('Guardado', { timeout: 15_000 })

  // 5. Publicar.
  await page.getByRole('tab', { name: 'Publicar' }).click()
  await page.getByRole('button', { name: 'Publicado' }).click()
  await expect(page.getByRole('button', { name: 'Publicado' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // 6. Convidar o cliente (anfitrião) → link de acesso.
  await page.getByRole('tab', { name: 'Anfitriões' }).click()
  await page.getByLabel('Email').fill(CLIENT)
  await page.getByLabel('Nome', { exact: true }).fill('Cliente Studio')
  await page.getByRole('button', { name: 'Criar acesso' }).click()
  const accessLink = (await page.getByTestId('access-link').textContent())?.trim() ?? ''
  expect(accessLink).toContain('/auth/confirm?token_hash=')
  await expect(page.getByTestId('studio-member')).toContainText(CLIENT)

  // 7. Página pública: conteúdo e inscrição.
  const guest = await browser.newPage()
  await guest.goto(`/c/${SLUG}`)
  await expect(guest.getByRole('heading', { level: 1 })).toHaveText('Cerâmica para principiantes')
  await expect(guest.getByRole('heading', { name: 'Informações' })).toBeAttached()
  await expect(guest.getByText('45 €')).toBeAttached()
  await expect(guest.getByRole('heading', { name: 'Formadores' })).toBeAttached()
  await expect(guest.getByText('Leonor Barro')).toBeAttached()
  const form = guest.locator('form.rsvp-form')
  await form.getByLabel(/^Nome/).fill('Rui Aprendiz')
  await form.getByLabel(/^Email/).fill(`rui-${RUN}@example.com`)
  await form.getByLabel('Traz avental?').check()
  await form.getByLabel(/Aceito que os anfitriões/).check()
  await guest.waitForTimeout(3_200)
  await form.getByRole('button', { name: 'Enviar resposta' }).click()
  await expect(guest.getByText('Está lacrado.')).toBeVisible()
  await guest.close()

  // 8. O cliente entra pelo link e vê a inscrição no admin do convite.
  const clientContext = await browser.newContext()
  const client = await clientContext.newPage()
  await client.goto(accessLink)
  await expect(client).toHaveURL(new RegExp(`/c/${SLUG}/admin$`))
  await expect(client.getByTestId('admin-event-title')).toHaveText(TITLE)
  await expect(
    client.getByTestId('response-row').filter({ hasText: 'Rui Aprendiz' }),
  ).toContainText('Sim')
  await clientContext.close()

  // 9. Aparece na lista do Studio como publicado.
  await page.goto('/studio')
  await expect(page.getByTestId('studio-event-row').filter({ hasText: TITLE })).toContainText(
    'Publicado',
  )
})

test('Studio: temas (22), tipos e clientes abrem', async ({ page }) => {
  await page.goto('/studio/temas')
  await loginWithCode(page, OWNER)
  await expect(page.getByTestId('studio-theme')).toHaveCount(22)
  await page.goto('/studio/tipos')
  await expect(page.getByRole('heading', { name: 'Workshop' })).toBeVisible()
  await page.goto('/studio/clientes')
  await expect(page.getByRole('heading', { name: 'Clientes' })).toBeVisible()
})
