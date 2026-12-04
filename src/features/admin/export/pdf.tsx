import 'server-only'

import { Document, Page, StyleSheet, Text, View, renderToBuffer } from '@react-pdf/renderer'

import type { FieldSchema } from '@/features/forms/schema'
import { readableOn } from '@/features/themes/css'
import type { ThemeTokens } from '@/features/themes/schema'

import { cellText, computeStats, responseColumns, type ResponseRow } from '../responses'

const YES_NO = { yes: 'Sim', no: 'Não' }

const dateFormat = new Intl.DateTimeFormat('pt-PT', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/Lisbon',
})

/**
 * PDF das respostas (A4 horizontal) com as cores do tema do convite. Usa as
 * fontes base do PDF (Times e Helvetica): sem downloads e com acentos portugueses.
 */
export async function buildPdf(opts: {
  title: string
  subtitle: string
  schema: FieldSchema
  rows: ResponseRow[]
  tokens: ThemeTokens
  filtersNote: string | null
}) {
  const c = opts.tokens.colors
  // Só colunas com alguma resposta (cabe mais no papel).
  const columns = responseColumns(opts.schema).filter((col) =>
    opts.rows.some((r) => cellText(col.field, r, 'pt', YES_NO) !== ''),
  )
  const stats = computeStats(opts.rows, opts.schema)
  const width = `${Math.floor(100 / Math.max(1, columns.length + 1))}%`

  const s = StyleSheet.create({
    page: { padding: 32, fontFamily: 'Helvetica', fontSize: 8, color: '#222222' },
    title: { fontFamily: 'Times-Roman', fontSize: 22, color: c.primary },
    subtitle: { marginTop: 2, fontSize: 9, color: '#555555' },
    stats: { flexDirection: 'row', gap: 16, marginTop: 12, marginBottom: 12 },
    stat: { fontSize: 9 },
    statValue: { fontFamily: 'Helvetica-Bold', fontSize: 12, color: c.primary },
    header: {
      flexDirection: 'row',
      backgroundColor: c.primary,
      color: readableOn(c.primary),
      fontFamily: 'Helvetica-Bold',
    },
    row: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#DDDDDD' },
    cell: { padding: 4, width },
    footer: {
      position: 'absolute',
      bottom: 16,
      left: 32,
      right: 32,
      fontSize: 7,
      color: '#888888',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
  })

  const doc = (
    <Document title={opts.title} author="RSVP Studio" language="pt-PT">
      <Page size="A4" orientation="landscape" style={s.page}>
        <Text style={s.title}>{opts.title}</Text>
        <Text style={s.subtitle}>
          {opts.subtitle}
          {opts.filtersNote ? ` · ${opts.filtersNote}` : ''}
        </Text>
        <View style={s.stats}>
          {(
            [
              ['Respostas', stats.replies],
              ['Vão', stats.yes],
              ['Não vão', stats.no],
              ['Pessoas confirmadas', stats.people],
            ] as const
          ).map(([label, value]) => (
            <Text key={label} style={s.stat}>
              <Text style={s.statValue}>{value} </Text>
              {label}
            </Text>
          ))}
        </View>
        <View style={s.header} fixed>
          {columns.map((col) => (
            <Text key={col.key} style={s.cell}>
              {col.label}
            </Text>
          ))}
          <Text style={s.cell}>Recebida</Text>
        </View>
        {opts.rows.map((row) => (
          <View key={row.id} style={s.row} wrap={false}>
            {columns.map((col) => (
              <Text key={col.key} style={s.cell}>
                {cellText(col.field, row, 'pt', YES_NO)}
              </Text>
            ))}
            <Text style={s.cell}>{dateFormat.format(new Date(row.created_at))}</Text>
          </View>
        ))}
        <View style={s.footer} fixed>
          <Text>RSVP Studio · convites digitais</Text>
          <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
  return renderToBuffer(doc)
}
