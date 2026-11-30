import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 3000)
const baseURL = `http://localhost:${PORT}`
/** Mock da Vercel Domains API (tests/mock-vercel/server.mjs), usado pela app nos e2e. */
const MOCK_VERCEL_PORT = 4010

/**
 * E2E dos fluxos críticos. Corre contra `next start` (fazer `pnpm build` antes).
 * Os subdomínios `*.localhost` resolvem para 127.0.0.1 no Chromium sem configuração.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    trace: 'off',
    locale: 'pt-PT',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Permite usar um Chromium já instalado (ex.: PW_CHROMIUM_PATH=/opt/pw-browsers/chromium).
        launchOptions: process.env.PW_CHROMIUM_PATH
          ? { executablePath: process.env.PW_CHROMIUM_PATH }
          : {},
      },
    },
  ],
  webServer: [
    {
      command: 'node tests/mock-vercel/server.mjs',
      url: `http://127.0.0.1:${MOCK_VERCEL_PORT}/__mock/state`,
      reuseExistingServer: !process.env.CI,
      env: { MOCK_VERCEL_PORT: String(MOCK_VERCEL_PORT), MOCK_VERCEL_TOKEN: 'test' },
    },
    {
      command: `pnpm start -p ${PORT}`,
      // A home responde 200 mesmo sem Supabase (o /api/health devolve 503 nesse caso).
      url: baseURL,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      // Valores de teste (não são segredos): a app fala com o mock em vez da Vercel.
      env: {
        VERCEL_API_URL: `http://127.0.0.1:${MOCK_VERCEL_PORT}`,
        VERCEL_API_TOKEN: 'test',
        VERCEL_PROJECT_ID: 'prj_test',
      },
    },
  ],
})
