import { expect, test } from '@playwright/test'

import { hasSupabase, loginWithCode } from './helpers/auth'

/**
 * Aceitação da Fase 6 (contra o mock da Vercel, tests/mock-vercel/server.mjs): o owner
 * liga um domínio próprio a um convite no Studio, vê os registos DNS, a Vercel (mock)
 * confirma, e o domínio passa a servir o convite. O Chromium resolve `*.example` para
 * 127.0.0.1, como se o DNS já apontasse para a Vercel.
 */
test.skip(!hasSupabase, 'precisa do Supabase local (E2E_SUPABASE=1)')
test.describe.configure({ mode: 'serial' })
test.use({
  launchOptions: {
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: ['--host-resolver-rules=MAP *.example 127.0.0.1'],
  },
})

const OWNER = 'owner@lacrado.test'
const EVENT_ID = '10000000-0000-4000-a000-00000000000a' // teresa-e-paulo (seed)
const RUN = String(Date.now()).slice(-6)
const DOMAIN = `teresa-paulo-${RUN}.example`
const MOCK = 'http://127.0.0.1:4010'

function inDays(n: number) {
  return new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
}

test('o owner liga um domínio próprio e o convite abre nele', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(90_000)
  const port = new URL(baseURL!).port

  await page.goto(`/studio/convites/${EVENT_ID}?separador=domain`)
  await loginWithCode(page, OWNER)
  await expect(page.getByRole('tab', { name: 'Domínio' })).toHaveAttribute('aria-selected', 'true')

  // 1. Adicionar → a Vercel (mock) pede DNS e verificação.
  await page
    .getByRole('textbox', { name: 'Domínio', exact: true })
    .fill(`https://${DOMAIN.toUpperCase()}/`)
  await page.getByRole('button', { name: 'Adicionar domínio' }).click()
  const card = page.getByTestId('domain-card').filter({ hasText: DOMAIN })
  await expect(card.getByTestId('domain-status').last()).toHaveText('A verificar')
  await expect(card).toContainText(`www.${DOMAIN}`)
  await expect(card.getByTestId('dns-record').filter({ hasText: '76.76.21.21' })).toContainText('A')
  await expect(
    card.getByTestId('dns-record').filter({ hasText: 'cname.vercel-dns.com' }),
  ).toContainText('www')
  await expect(
    card.getByTestId('dns-record').filter({ hasText: 'vc-domain-verify' }).first(),
  ).toContainText('_vercel')

  // 2. DNS criado → "Verificar agora" → ativo.
  await fetch(`${MOCK}/__mock/verify?domain=${DOMAIN}`, { method: 'POST' })
  await card.getByRole('button', { name: 'Verificar agora' }).click()
  await expect(card.getByTestId('domain-status').last()).toHaveText('Ativo')

  // 3. Dados de compra com renovação próxima → alerta no painel.
  await card.getByLabel('Registrar').fill('PTisp')
  await card.getByLabel('Renova em').fill(inDays(10))
  await card.getByRole('button', { name: 'Guardar' }).click()
  await expect(card.getByText('Guardado.')).toBeVisible()
  await page.goto('/studio')
  await expect(page.getByTestId('domain-alert').filter({ hasText: DOMAIN })).toContainText(
    'renovação',
  )
  await page.goto('/studio/dominios')
  await expect(page.getByTestId('domain-row').filter({ hasText: DOMAIN })).toContainText('Ativo')

  // 4. O convite abre no domínio (cache do proxy vazia para este host novo).
  const ctx = await browser.newContext()
  const p = await ctx.newPage()
  const res = await p.goto(`http://${DOMAIN}:${port}/`)
  expect(res?.status()).toBe(200)
  expect(res?.headers()['x-robots-tag']).toContain('noindex')
  await expect(p.getByRole('heading', { level: 1 })).toBeVisible()
  // www → apex
  await p.goto(`http://www.${DOMAIN}:${port}/en`)
  await expect(p).toHaveURL(`http://${DOMAIN}:${port}/en`)
  // A área do anfitrião fica no endereço da plataforma: 308 para /c/<slug>/admin.
  // (Em `next start` o Next torna o Location relativo, porque o request.url local é sempre
  // localhost; na Vercel o request.url tem o host real e o redirect fica absoluto.)
  const adminHop = (await p.goto(`http://${DOMAIN}:${port}/admin`))?.request().redirectedFrom()
  const adminRedirect = await adminHop?.response()
  expect(adminRedirect?.status()).toBe(308)
  expect(adminRedirect?.headers().location).toMatch(/\/c\/teresa-e-paulo\/admin$/)
  // Nunca indexado.
  const robots = await (await p.goto(`http://${DOMAIN}:${port}/robots.txt`))!.text()
  expect(robots).toContain('Disallow: /')
  await ctx.close()

  // 5. Remover.
  await page.goto(`/studio/convites/${EVENT_ID}?separador=domain`)
  page.once('dialog', (d) => d.accept())
  await page
    .getByTestId('domain-card')
    .filter({ hasText: DOMAIN })
    .getByRole('button', { name: 'Remover' })
    .click()
  await expect(page.getByTestId('domain-card').filter({ hasText: DOMAIN })).toHaveCount(0)
  const state = (await (await fetch(`${MOCK}/__mock/state`)).json()) as { name: string }[]
  expect(state.map((d) => d.name)).not.toContain(DOMAIN)
})
