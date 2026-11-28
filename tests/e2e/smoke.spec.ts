import { expect, test } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 3000)

test.describe('Fase 0 — smoke', () => {
  test('a página hello renderiza em PT-PT', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Lacrado/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Olá do Lacrado')
    // O estado do Supabase resolve-se (ligado ou não, conforme o ambiente). Durante o
    // streaming o fallback "a verificar…" e o resultado coexistem por instantes no DOM.
    await expect(
      page.locator('[data-testid="supabase-status"]:is([data-state="ok"], [data-state="error"])'),
    ).toBeVisible()
  })

  test('a página hello renderiza em inglês em /en', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello from Lacrado')
  })

  test('o link de língua alterna entre PT e EN', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/en$/)
    await page.getByRole('link', { name: 'Português' }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Olá do Lacrado')
  })

  test('convite por subdomínio (slug.localhost)', async ({ page }) => {
    const res = await page.goto(`http://teste.localhost:${PORT}/`)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Convite: teste')
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('convite pelo fallback /c/<slug>', async ({ page }) => {
    await page.goto('/c/teste')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Convite: teste')
  })

  test('subdomínio reservado, /sites direto e rotas inexistentes dão 404', async ({ page }) => {
    expect((await page.goto(`http://studio.localhost:${PORT}/`))?.status()).toBe(404)
    expect((await page.goto('/sites/teste'))?.status()).toBe(404)
    expect((await page.goto('/nao-existe'))?.status()).toBe(404)
  })
})
