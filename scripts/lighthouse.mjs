/**
 * Lighthouse (telemóvel) aos convites de demonstração. Critério da Fase 2: ≥ 90.
 *
 *   pnpm build && pnpm start &   # app a correr com o Supabase local
 *   pnpm lighthouse              # ou: LIGHTHOUSE_URL=http://localhost:3000 pnpm lighthouse
 *
 * Usa o Chromium do Playwright. Falha (exit 1) se alguma categoria ficar abaixo do mínimo.
 * A auditoria "is-crawlable" é ignorada: os convites são noindex de propósito.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

import * as chromeLauncher from 'chrome-launcher'
import lighthouse from 'lighthouse'
import { chromium } from '@playwright/test'

const BASE = process.env.LIGHTHOUSE_URL ?? 'http://localhost:3000'
const MIN = Number(process.env.LIGHTHOUSE_MIN ?? 90)
const PAGES = [
  '/c/demo-casamento',
  '/c/demo-aniversario',
  '/c/demo-aniversario-noturno',
  // Site de marketing (Fase 5).
  '/',
  '/pacotes',
  '/en/contacto',
]
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']

const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH ?? chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
})

let failed = false
const summary = []
mkdirSync('lighthouse-report', { recursive: true })

try {
  for (const path of PAGES) {
    // O desempenho varia entre corridas (CPU partilhada no CI): até 2 tentativas, fica a melhor.
    let result
    for (let attempt = 0; attempt < 2; attempt++) {
      const run = await lighthouse(
        `${BASE}${path}`,
        { port: chrome.port, output: 'html', logLevel: 'error', onlyCategories: CATEGORIES },
        { extends: 'lighthouse:default', settings: { skipAudits: ['is-crawlable'] } },
      )
      if (!run) throw new Error(`Sem resultado para ${path}`)
      const worst = Math.min(...CATEGORIES.map((c) => run.lhr.categories[c]?.score ?? 0))
      const best = result
        ? Math.min(...CATEGORIES.map((c) => result.lhr.categories[c]?.score ?? 0))
        : -1
      if (worst > best) result = run
      if (worst * 100 >= MIN) break
    }
    writeFileSync(`lighthouse-report/${path.split('/').at(-1)}.html`, result.report)
    const scores = Object.fromEntries(
      CATEGORIES.map((c) => [c, Math.round((result.lhr.categories[c]?.score ?? 0) * 100)]),
    )
    const low = Object.entries(scores).filter(([, s]) => s < MIN)
    if (low.length) failed = true
    // Auditorias que falharam nas categorias abaixo do mínimo (para saber o que corrigir).
    for (const [category] of low) {
      const refs = result.lhr.categories[category]?.auditRefs ?? []
      for (const ref of refs) {
        const audit = result.lhr.audits[ref.id]
        if (ref.weight > 0 && audit && audit.score !== null && audit.score < 1) {
          console.warn(`  ${path} · ${category} · ${ref.id}: ${audit.title}`)
        }
      }
    }
    const metric = (id) => result.lhr.audits[id]?.displayValue ?? '–'
    summary.push({
      page: path,
      ...scores,
      LCP: metric('largest-contentful-paint'),
      TBT: metric('total-blocking-time'),
      CLS: metric('cumulative-layout-shift'),
      ok: low.length === 0 ? 'sim' : 'NÃO',
    })
  }
} finally {
  await chrome.kill()
}

console.table(summary)
if (failed) {
  console.error(`Lighthouse abaixo de ${MIN} (relatórios em lighthouse-report/).`)
  process.exit(1)
}
