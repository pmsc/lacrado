import 'server-only'

import { BUCKET } from '@/features/gallery/public'
import { createAdminClient } from '@/lib/supabase/admin'

/**
 * RGPD: depois de `events.data_retention_until`, apaga os dados pessoais do convite
 * (respostas ficam só com números agregados; convidados, grupos e fotos são apagados).
 * Os ficheiros das fotos saem do Storage antes da anonimização na BD.
 */
export async function runRetention(now = new Date()) {
  const admin = createAdminClient()
  const { data: events } = await admin
    .from('events')
    .select('id, slug')
    .lt('data_retention_until', now.toISOString())
    .is('data_purged_at', null)
    .limit(20)
  const report: { slug: string; result: unknown }[] = []
  for (const e of events ?? []) {
    const { data: photos } = await admin.from('event_photos').select('path').eq('event_id', e.id)
    const paths = (photos ?? []).map((p) => p.path)
    for (let i = 0; i < paths.length; i += 100) {
      await admin.storage.from(BUCKET).remove(paths.slice(i, i + 100))
    }
    const { data, error } = await admin.rpc('purge_event_data', { p_event_id: e.id })
    report.push({ slug: e.slug, result: error ? { error: error.message } : data })
  }
  return report
}
