import 'server-only'

import ExcelJS from 'exceljs'

import type { FieldSchema } from '@/features/forms/schema'

import { cellText, computeStats, responseColumns, type ResponseRow } from '../responses'

const YES_NO = { yes: 'Sim', no: 'Não' }

/** Excel com as respostas (já filtradas e ordenadas) e uma folha de resumo. */
export async function buildXlsx(opts: {
  title: string
  schema: FieldSchema
  rows: ResponseRow[]
  primary: string
}) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'RSVP Studio'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Respostas', { views: [{ state: 'frozen', ySplit: 1 }] })
  const columns = responseColumns(opts.schema)
  sheet.columns = [
    ...columns.map((c) => ({
      header: c.label,
      key: c.key,
      width: Math.min(40, Math.max(12, c.label.length + 4)),
    })),
    { header: 'Recebida em', key: '_created', width: 20 },
    { header: 'Origem', key: '_origin', width: 12 },
  ]
  for (const row of opts.rows) {
    sheet.addRow({
      ...Object.fromEntries(
        columns.map((c) => {
          const raw = row.data[c.key]
          return [
            c.key,
            c.field.type === 'number' && raw !== undefined && raw !== ''
              ? Number(raw)
              : cellText(c.field, row, 'pt', YES_NO),
          ]
        }),
      ),
      _created: new Date(row.created_at),
      _origin:
        row.origin === 'admin' ? 'Anfitrião' : row.origin === 'import' ? 'Importada' : 'Convidado',
    })
  }
  const header = sheet.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: `FF${opts.primary.replace('#', '')}` },
  }
  sheet.getColumn('_created').numFmt = 'dd/mm/yyyy hh:mm'
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columnCount } }

  const stats = computeStats(opts.rows, opts.schema)
  const summary = workbook.addWorksheet('Resumo')
  summary.columns = [{ width: 36 }, { width: 14 }]
  summary.addRow([opts.title]).font = { bold: true, size: 14 }
  summary.addRow([])
  summary.addRows([
    ['Respostas', stats.replies],
    ['Vão', stats.yes],
    ['Não vão', stats.no],
    ['Pessoas confirmadas', stats.people],
  ])
  for (const option of stats.options) {
    summary.addRow([])
    summary.addRow([option.label]).font = { bold: true }
    for (const c of option.counts) summary.addRow([c.label, c.count])
  }
  if (stats.dietary?.notes.length) {
    summary.addRow([])
    summary.addRow([stats.dietary.label]).font = { bold: true }
    for (const n of stats.dietary.notes) summary.addRow([n.name, n.text])
  }

  return Buffer.from(await workbook.xlsx.writeBuffer())
}
