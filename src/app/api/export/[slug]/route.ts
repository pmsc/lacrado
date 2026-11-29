import { buildPdf } from '@/features/admin/export/pdf'
import { buildXlsx } from '@/features/admin/export/xlsx'
import { loadAdminData } from '@/features/admin/load'
import { applyFilters, filtersFromParams } from '@/features/admin/responses'
import { getCurrentUser } from '@/lib/auth/session'
import { pickLocalized } from '@/lib/i18n/localized'
import { isValidSlug } from '@/lib/reserved-slugs'

/**
 * Exportação das respostas: `/api/export/<slug>?format=xlsx|pdf&form=rsvp&<filtros>`.
 * Só membros do convite (sessão + RLS); os filtros são os mesmos da tabela do admin.
 * Excel em todos os pacotes (`excel_export`); PDF a partir do Premium (`pdf_export`).
 */
export async function GET(request: Request, { params }: RouteContext<'/api/export/[slug]'>) {
  const { slug } = await params
  if (!isValidSlug(slug)) return new Response('Not found', { status: 404 })
  if (!(await getCurrentUser())) return new Response('Unauthorized', { status: 401 })

  const admin = await loadAdminData(slug, '/admin')
  if (!admin) return new Response('Forbidden', { status: 403 })

  const url = new URL(request.url)
  const format = url.searchParams.get('format') === 'pdf' ? 'pdf' : 'xlsx'
  if (format === 'pdf' ? !admin.features.pdf_export : !admin.features.excel_export) {
    return new Response('Forbidden', { status: 403 })
  }
  const form = admin.forms.find((f) => f.key === url.searchParams.get('form')) ?? admin.forms[0]
  if (!form) return new Response('Not found', { status: 404 })

  const filters = filtersFromParams(url.searchParams)
  const rows = applyFilters(admin.rows[form.key] ?? [], form.schema, filters)
  const formTitle = pickLocalized(form.title, 'pt') || form.key
  const stamp = new Date().toISOString().slice(0, 10)
  const filename = `respostas-${slug}-${stamp}.${format}`
  const filtered =
    filters.q || filters.attending !== 'all' || Object.keys(filters.options).length > 0

  const body =
    format === 'pdf'
      ? await buildPdf({
          title: admin.event.title,
          subtitle: `${formTitle} · ${rows.length} respostas · exportado em ${new Intl.DateTimeFormat('pt-PT', { dateStyle: 'long', timeZone: 'Europe/Lisbon' }).format(new Date())}`,
          schema: form.schema,
          rows,
          tokens: admin.tokens,
          filtersNote: filtered ? 'com filtros' : null,
        })
      : await buildXlsx({
          title: admin.event.title,
          schema: form.schema,
          rows,
          primary: admin.tokens.colors.primary,
        })

  return new Response(new Uint8Array(body), {
    headers: {
      'Content-Type':
        format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
