import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Lê uma migration e devolve os literais JSON (`'…'::jsonb` e `$json$…$json$::jsonb`). */
export function jsonLiterals(migration: string): unknown[] {
  const sql = readFileSync(join(process.cwd(), 'supabase/migrations', migration), 'utf8')
  const quoted = [...sql.matchAll(/'((?:[^']|'')*)'::jsonb/g)].map((m) => m[1]!.replace(/''/g, "'"))
  const dollar = [...sql.matchAll(/\$json\$([\s\S]*?)\$json\$::jsonb/g)].map((m) => m[1]!)
  return [...quoted, ...dollar].map((text) => JSON.parse(text) as unknown)
}
