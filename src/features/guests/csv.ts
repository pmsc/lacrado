/**
 * Importação da lista de convidados a partir de CSV (Excel/Google Sheets/Numbers).
 * Aceita `;` (Excel em PT) ou `,`, aspas, BOM e cabeçalhos em PT ou EN. Pura e testada.
 */

export type GuestInput = {
  name: string
  email: string | null
  phone: string | null
  group: string | null
  maxParty: number
}

export type CsvResult = { rows: GuestInput[]; errors: { line: number; message: string }[] }

const HEADERS: Record<keyof GuestInput, string[]> = {
  name: ['nome', 'name', 'convidado', 'guest'],
  email: ['email', 'e-mail', 'correio'],
  phone: ['telefone', 'telemovel', 'telemóvel', 'phone', 'mobile', 'whatsapp'],
  group: ['grupo', 'group', 'mesa', 'table'],
  maxParty: ['pessoas', 'n pessoas', 'nº pessoas', 'max', 'maximo', 'máximo', 'people', 'party'],
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
export const MAX_IMPORT_ROWS = 1000

function splitLine(line: string, delimiter: string) {
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === delimiter) {
      cells.push(cell)
      cell = ''
    } else cell += ch
  }
  cells.push(cell)
  return cells.map((c) => c.trim())
}

const normalize = (h: string) =>
  h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[º°.]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export function parseGuestCsv(text: string): CsvResult {
  const lines = text
    .replace(/^﻿/, '')
    .split(/\r\n|\n|\r/)
    .map((l, i) => ({ text: l, line: i + 1 }))
    .filter((l) => l.text.trim() !== '')
  if (!lines.length) return { rows: [], errors: [{ line: 1, message: 'empty' }] }

  const first = lines[0]!.text
  const delimiter = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ';' : ','
  const header = splitLine(first, delimiter).map(normalize)
  const col = Object.fromEntries(
    (Object.keys(HEADERS) as (keyof GuestInput)[]).map((k) => [
      k,
      header.findIndex((h) => HEADERS[k].map(normalize).includes(h)),
    ]),
  ) as Record<keyof GuestInput, number>
  // Sem cabeçalho reconhecido: a 1.ª coluna é o nome, a 2.ª o email (lista simples).
  const hasHeader = col.name >= 0
  if (!hasHeader) Object.assign(col, { name: 0, email: 1, phone: -1, group: -1, maxParty: -1 })

  const rows: GuestInput[] = []
  const errors: CsvResult['errors'] = []
  for (const { text: raw, line } of hasHeader ? lines.slice(1) : lines) {
    if (rows.length >= MAX_IMPORT_ROWS) {
      errors.push({ line, message: 'too_many_rows' })
      break
    }
    const cells = splitLine(raw, delimiter)
    const get = (k: keyof GuestInput) => (col[k] >= 0 ? (cells[col[k]] ?? '').trim() : '')
    const name = get('name')
    if (!name) {
      errors.push({ line, message: 'missing_name' })
      continue
    }
    const email = get('email').toLowerCase() || null
    if (email && !EMAIL_RE.test(email)) {
      errors.push({ line, message: 'invalid_email' })
      continue
    }
    const partyRaw = get('maxParty')
    const maxParty = partyRaw ? Number.parseInt(partyRaw, 10) : 1
    if (!Number.isInteger(maxParty) || maxParty < 1 || maxParty > 50) {
      errors.push({ line, message: 'invalid_party' })
      continue
    }
    rows.push({
      name: name.slice(0, 120),
      email,
      phone: get('phone').slice(0, 30) || null,
      group: get('group').slice(0, 80) || null,
      maxParty,
    })
  }
  return { rows, errors }
}
