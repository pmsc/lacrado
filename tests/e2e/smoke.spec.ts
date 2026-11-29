import { expect, test } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 3000)

test.describe('Smoke', () => {
  test('a página inicial renderiza em PT-PT', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Lacrado/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'O convite chega lacrado. A emoção abre-o.',
    )
  })

  test('a página inicial renderiza em inglês em /en', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'The invitation arrives sealed. Excitement opens it.',
    )
  })

  test('o link de língua alterna entre PT e EN', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/en$/)
    await page.getByRole('link', { name: 'Português' }).click()
    // O next-intl usa /pt ao voltar à língua por defeito (para atualizar o cookie).
    await expect(page).toHaveURL(/:\d+\/(pt)?$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT')
  })

  test('subdomínio reservado, /sites direto e rotas inexistentes dão 404', async ({ page }) => {
    expect((await page.goto(`http://studio.localhost:${PORT}/`))?.status()).toBe(404)
    expect((await page.goto('/sites/teste'))?.status()).toBe(404)
    expect((await page.goto('/nao-existe'))?.status()).toBe(404)
  })
})
