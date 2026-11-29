import { expect, test } from '@playwright/test'

import { hasSupabase, loginWithCode, waitForLoginEmail } from './helpers/auth'

const PORT = Number(process.env.PORT ?? 3000)

// Utilizadores do supabase/seed.sql.
const OWNER = 'owner@lacrado.test'
const CLIENT_A = 'cliente-a@lacrado.test' // host de teresa-e-paulo
const CLIENT_B = 'cliente-b@lacrado.test' // host de festa-da-ana

test.describe('Fase 1 — autenticação e permissões', () => {
  test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')

  test('sem sessão, /studio e o admin do convite redirecionam para o login certo', async ({
    page,
  }) => {
    await page.goto('/studio')
    await expect(page).toHaveURL(/\/auth\/login\?next=%2Fstudio$/)
    await expect(page.getByRole('heading', { name: 'Entrar no Studio' })).toBeVisible()

    await page.goto('/c/teresa-e-paulo/admin')
    await expect(page).toHaveURL(/\/c\/teresa-e-paulo\/admin\/login\?next=/)
    await expect(page.getByRole('heading', { name: 'Área do anfitrião' })).toBeVisible()

    await page.goto(`http://teresa-e-paulo.localhost:${PORT}/admin`)
    await expect(page).toHaveURL(
      `http://teresa-e-paulo.localhost:${PORT}/admin/login?next=%2Fadmin`,
    )
  })

  test('o owner entra no Studio com o código de 6 dígitos', async ({ page }) => {
    await page.goto('/studio')
    await loginWithCode(page, OWNER)
    await expect(page).toHaveURL(/\/studio$/)
    await expect(page.getByTestId('studio-greeting')).toHaveText('Olá, Dono Lacrado')
    // 5 do seed + 7 demos (migration *_demo_events.sql); o e2e do Studio pode publicar mais.
    await expect(page.getByTestId('count-published')).toHaveText(/^\d+$/)
    expect(Number(await page.getByTestId('count-published').textContent())).toBeGreaterThanOrEqual(
      12,
    )
  })

  test('o cliente A vê o seu convite e recebe 403 no convite de outro cliente e no Studio', async ({
    page,
  }) => {
    await page.goto('/c/teresa-e-paulo/admin')
    await loginWithCode(page, CLIENT_A)
    await expect(page).toHaveURL(/\/c\/teresa-e-paulo\/admin$/)
    await expect(page.getByTestId('admin-event-title')).toHaveText('Casamento Teresa & Paulo')
    await expect(page.getByTestId('admin-replies')).toHaveText('2 respostas')

    const other = await page.goto('/c/festa-da-ana/admin')
    expect(other?.status()).toBe(403)
    await expect(page.getByRole('heading', { name: 'Sem acesso' })).toBeVisible()

    const studio = await page.goto('/studio')
    expect(studio?.status()).toBe(403)
  })

  test('o cliente B entra pelo link mágico no subdomínio do seu convite', async ({ page }) => {
    const base = `http://festa-da-ana.localhost:${PORT}`
    await page.goto(`${base}/admin`)
    const since = new Date()
    await page.getByLabel('Email').fill(CLIENT_B)
    await page.getByRole('button', { name: 'Receber código de acesso' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    const { link } = await waitForLoginEmail(CLIENT_B, since)
    expect(link, 'link mágico no email').toBeTruthy()
    // O link aponta para o host onde o acesso foi pedido.
    expect(link).toContain(`${base}/auth/confirm?token_hash=`)
    await page.goto(link!)
    await expect(page).toHaveURL(`${base}/admin`)
    await expect(page.getByTestId('admin-event-title')).toHaveText('Aniversário da Ana')

    // A sessão vale só para este host: o convite A noutro host continua a pedir login.
    await page.goto('/c/teresa-e-paulo/admin')
    await expect(page).toHaveURL(/\/admin\/login/)
  })

  test('um email sem acesso recebe a mesma resposta (não revela contas)', async ({ page }) => {
    await page.goto('/auth/login')
    await page.getByLabel('Email').fill('ninguem@lacrado.test')
    await page.getByRole('button', { name: 'Receber código de acesso' }).click()
    await expect(page.getByRole('status')).toContainText('Se este email tiver acesso')
  })

  test('código errado mostra erro', async ({ page }) => {
    await page.goto('/auth/login')
    await page.getByLabel('Email').fill('viewer-a@lacrado.test')
    await page.getByRole('button', { name: 'Receber código de acesso' }).click()
    await page.getByLabel('Código de 6 dígitos').fill('000000')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.locator('#login-error')).toContainText('não é válido')
  })
})
