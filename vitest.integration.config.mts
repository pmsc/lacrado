import { defineConfig } from 'vitest/config'

/**
 * Testes de integração contra o Supabase local (`pnpm db:start` + `pnpm db:reset`).
 * Lê SUPABASE_URL / chaves de .env.local (ou do ambiente, no CI).
 */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    setupFiles: ['tests/integration/setup.ts'],
    testTimeout: 20_000,
    fileParallelism: false,
  },
})
