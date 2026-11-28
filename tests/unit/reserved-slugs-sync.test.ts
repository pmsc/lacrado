import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { RESERVED_SLUGS } from '@/lib/reserved-slugs'

/** Lê a lista de public.reserved_slugs() da migration (fonte da verdade na BD). */
function slugsFromMigration() {
  const sql = readFileSync(
    join(process.cwd(), 'supabase/migrations/20261128120000_extensions_and_helpers.sql'),
    'utf8',
  )
  const body = sql.match(/select array\[([\s\S]*?)\]::text\[\]/)?.[1]
  if (!body) throw new Error('Lista de slugs reservados não encontrada na migration')
  return [...body.matchAll(/'([^']+)'/g)].map((m) => m[1])
}

describe('slugs reservados', () => {
  it('a lista do TypeScript é igual à da base de dados', () => {
    expect([...RESERVED_SLUGS].sort()).toEqual(slugsFromMigration().sort())
  })
})
