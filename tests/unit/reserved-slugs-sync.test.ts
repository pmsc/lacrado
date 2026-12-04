import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { RESERVED_SLUGS } from '@/lib/reserved-slugs'

/**
 * Lê a lista de public.reserved_slugs() da migration mais recente que a define
 * (fonte da verdade na BD; as migrations aplicadas nunca se editam).
 */
function slugsFromMigration() {
  const dir = join(process.cwd(), 'supabase/migrations')
  const sql = readdirSync(dir)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .filter((s) => /function public\.reserved_slugs\(\)/.test(s))
    .at(-1)!
  const body = sql.match(/select array\[([\s\S]*?)\]::text\[\]/)?.[1]
  if (!body) throw new Error('Lista de slugs reservados não encontrada na migration')
  return [...body.matchAll(/'([^']+)'/g)].map((m) => m[1])
}

describe('slugs reservados', () => {
  it('a lista do TypeScript é igual à da base de dados', () => {
    expect([...RESERVED_SLUGS].sort()).toEqual(slugsFromMigration().sort())
  })
})
