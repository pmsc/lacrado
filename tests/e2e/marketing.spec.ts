import { expect, test } from '@playwright/test'

import { hasSupabase, loginWithCode } from './helpers/auth'

const MAILPIT_URL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324'
const PAGES = [
  '/',
  '/como-funciona',
  '/temas',
  '/pacotes',
  '/contacto',
  '/privacidade',
  '/termos',
  '/cookies',
]

test.describe('Site de marketing', () => {
  test('todas as páginas abrem em PT e EN, com canonical e hreflang', async ({ page }) => {
    for (const path of PAGES) {
      for (const prefix of ['', '/en']) {
        const url = prefix + (path === '/' && prefix ? '' : path)
        const res = await page.goto(url)
        expect(res?.status(), url).toBe(200)
        await expect(page.getByRole('heading', { level: 1 }), url).toBeVisible()
        await expect(page.locator('link[rel="canonical"]'), url).toHaveCount(1)
        await expect(page.locator('link[rel="alternate"][hreflang="en"]'), url).toHaveCount(1)
      }
    }
  })

  test('as páginas legais e os preços estão marcados como PLACEHOLDER', async ({ page }) => {
    for (const path of ['/privacidade', '/termos', '/cookies']) {
      await page.goto(path)
      await expect(page.getByText(/PLACEHOLDER/).first()).toBeVisible()
    }
    await page.goto('/pacotes')
    await expect(page.getByTestId('package-card')).toHaveCount(3)
    await expect(page.getByTestId('package-price').first()).toContainText('PLACEHOLDER')
  })

  test('os convites de exemplo abrem a partir da página de temas', async ({ page }) => {
    await page.goto('/temas')
    const demos = page.getByTestId('demo-card')
    expect(await demos.count()).toBeGreaterThanOrEqual(7)
    await expect(page.getByTestId('theme-card').first()).toBeVisible()
    const href = await demos.first().getAttribute('href')
    expect(href).toMatch(/demo-/)
    const res = await page.goto(href!)
    expect(res?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('o pacote escolhido chega pré-selecionado ao formulário', async ({ page }) => {
    await page.goto('/pacotes')
    await page
      .getByTestId('package-card')
      .filter({ hasText: 'Exclusivo' })
      .getByRole('link')
      .click()
    await expect(page).toHaveURL(/\/contacto\?pacote=exclusivo$/)
    await expect(page.getByLabel(/^Pacote/)).toHaveValue('exclusivo')
  })

  test('robots.txt e sitemap.xml', async ({ request, page }) => {
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Disallow: /studio')
    expect(robots).toContain('Sitemap:')
    // Num convite (subdomínio) não se indexa nada. O browser resolve *.localhost; o Node não.
    const port = new URL(test.info().project.use.baseURL ?? 'http://localhost:3000').port || '3000'
    const invite = await (await page.goto(
      `http://demo-casamento.localhost:${port}/robots.txt`,
    ))!.text()
    expect(invite).toContain('Disallow: /')
    expect(invite).not.toContain('Sitemap:')
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('/pacotes</loc>')
    expect(sitemap).toContain('/en/contacto</loc>')
    expect(sitemap).not.toContain('/studio')
    const og = await request.get('/api/og/site?lang=pt')
    expect(og.headers()['content-type']).toContain('image/png')
  })
})

test.describe('Pedido de proposta', () => {
  test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')

  test('o visitante pede uma proposta; o owner recebe o email e vê o pedido no Studio', async ({
    page,
  }) => {
    const run = String(Date.now()).slice(-6)
    const name = `Joana Pedido ${run}`
    await page.goto('/contacto?pacote=premium')
    await page.getByLabel('Nome').fill(name)
    await page.getByLabel('Email').fill(`joana-${run}@example.com`)
    await page.getByLabel(/^Tipo de evento/).selectOption('casamento')
    await page.getByLabel(/^Data do evento/).fill('2027-09-18')
    await page.getByLabel('Mensagem').fill('Casamento para 120 pessoas em Sintra.')
    await page.getByLabel(/Aceito que o RSVP Studio/).check()
    await page.waitForTimeout(3_200)
    await page.getByRole('button', { name: 'Enviar pedido' }).click()
    await expect(page.getByRole('status')).toContainText('Pedido recebido.')

    // Email ao owner (Mailpit).
    await expect
      .poll(
        async () => {
          const res = await fetch(
            `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`subject:"${name}"`)}`,
          )
          const body = (await res.json()) as { messages: { To: { Address: string }[] }[] }
          return body.messages.some((m) => m.To.some((to) => to.Address === 'owner@lacrado.test'))
        },
        { timeout: 15_000, message: 'email do pedido ao owner' },
      )
      .toBe(true)

    // O pedido aparece no Studio, com o pacote, e o estado muda.
    await page.goto('/studio/pedidos')
    await loginWithCode(page, 'owner@lacrado.test')
    const row = page.getByTestId('lead-row').filter({ hasText: name })
    await expect(row).toBeVisible()
    await expect(row.getByTestId('lead-package')).toHaveText('Premium')
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === 'POST' && r.ok()),
      row.getByLabel('Estado').selectOption('contacted'),
    ])
    await page.reload()
    await expect(
      page.getByTestId('lead-row').filter({ hasText: name }).getByLabel('Estado'),
    ).toHaveValue('contacted')
  })
})
