import { devices, expect, test } from '@playwright/test'

/**
 * Fase 2 — página pública dos convites (demos da migration *_demo_events.sql e
 * convite com password do seed). Precisa do Supabase local: E2E_SUPABASE=1.
 */
test.skip(!process.env.E2E_SUPABASE, 'precisa do Supabase local (E2E_SUPABASE=1)')

const PORT = Number(process.env.PORT ?? 3000)
const { defaultBrowserType: _ignored, ...iPhone } = devices['iPhone 13']

test.describe('convites de demonstração (telemóvel)', () => {
  test.use(iPhone)

  test('casamento: quebrar o selo e ver o convite completo', async ({ page }) => {
    await page.goto('/c/demo-casamento')
    const seal = page.getByRole('button', { name: 'Quebrar o selo' })
    await expect(seal).toBeVisible()
    await seal.click()
    await expect(seal).toBeHidden()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Inês & Duarte')
    for (const title of [
      'A nossa história',
      'Programa',
      'Como chegar',
      'Presentes',
      'Guarde a data',
    ]) {
      await expect(page.getByRole('heading', { level: 2, name: title })).toBeAttached()
    }
    await expect(page.getByRole('link', { name: 'Google Maps' }).first()).toHaveAttribute(
      'href',
      /google\.com\/maps/,
    )
    // Sem scroll horizontal no telemóvel.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)

    // Já aberto nesta sessão: o selo não volta a aparecer.
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Quebrar o selo' })).toBeHidden()
  })

  test('aniversário: sem abertura, com contagem e RSVP', async ({ page }) => {
    await page.goto('/c/demo-aniversario')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Marta')
    await expect(page.getByText('faz 40 anos')).toBeVisible()
    await expect(page.getByRole('timer')).toBeAttached()
    await expect(page.getByRole('heading', { level: 2, name: 'Vens?' })).toBeAttached()
    await expect(page.getByRole('navigation', { name: 'Língua do convite' })).toHaveCount(0)
  })

  test.describe('com animações reduzidas', () => {
    test.use({ ...iPhone, reducedMotion: 'reduce' })
    test('a abertura abre sem animação', async ({ page }) => {
      await page.goto('/c/demo-casamento-romantico')
      await page.getByRole('button', { name: 'Abrir o envelope' }).click()
      await expect(page.getByRole('button', { name: 'Abrir o envelope' })).toBeHidden()
    })
  })
})

test('troca de língua: PT ↔ EN', async ({ page }) => {
  await page.goto('/c/demo-casamento-minimal')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT')
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/c\/demo-casamento-minimal\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
  await expect(page.getByRole('heading', { level: 2, name: 'Our story' })).toBeAttached()
  await page.getByRole('link', { name: 'Português' }).click()
  await expect(page).toHaveURL(/\/c\/demo-casamento-minimal$/)
  await expect(page.getByRole('heading', { level: 2, name: 'A nossa história' })).toBeAttached()
})

test('subdomínio: slug.localhost/en', async ({ page }) => {
  await page.goto(`http://demo-casamento-boho.localhost:${PORT}/en`)
  await expect(page.getByRole('heading', { level: 2, name: 'Our story' })).toBeAttached()
  await page.getByRole('link', { name: 'Português' }).click()
  await expect(page).toHaveURL(`http://demo-casamento-boho.localhost:${PORT}/`)
})

test('noindex, imagem de partilha e língua inexistente', async ({ page, request }) => {
  const res = await page.goto('/c/demo-casamento')
  expect(res?.headers()['x-robots-tag']).toContain('noindex')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  const og = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(og).toMatch(/\/api\/og\/demo-casamento\?lang=pt$/)

  const image = await request.get(new URL(og!).pathname + new URL(og!).search)
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toBe('image/png')

  expect((await page.goto('/c/demo-aniversario/en'))?.status()).toBe(404)
  expect((await page.goto('/c/nao-existe-de-todo'))?.status()).toBe(404)
})

test('calendário .ics', async ({ request }) => {
  const res = await request.get('/api/ics/demo-casamento?lang=en')
  expect(res.status()).toBe(200)
  expect(res.headers()['content-type']).toContain('text/calendar')
  const body = await res.text()
  expect(body).toContain('SUMMARY:Inês & Duarte')
  expect(body).toContain('DTSTART:20270918T150000Z')
  // Convite com password: sem cookie de acesso não há .ics.
  expect((await request.get('/api/ics/jantar-secreto')).status()).toBe(404)
})

test('convite com password', async ({ page }) => {
  await page.goto('/c/jantar-secreto')
  await expect(page.getByRole('heading', { name: 'Convite privado' })).toBeVisible()
  await expect(page.getByText('Só para convidados')).toHaveCount(0)

  await page.getByLabel('Password').fill('errada')
  await page.getByRole('button', { name: 'Abrir convite' }).click()
  await expect(page.getByText(/não está correta/)).toBeVisible()

  await page.getByLabel('Password').fill('segredo')
  await page.getByRole('button', { name: 'Abrir convite' }).click()
  await expect(page.getByText('Só para convidados')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jantar secreto')

  // O acesso fica guardado (cookie encriptado) e vale para o .ics.
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jantar secreto')
  const ics = await page.request.get('/api/ics/jantar-secreto')
  expect(ics.status()).toBe(200)
})
