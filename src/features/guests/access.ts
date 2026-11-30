import 'server-only'

import { requireEventMember } from '@/lib/auth/guards'
import { getEventFeatures, type Features } from '@/lib/features'
import { createClient } from '@/lib/supabase/server'

/**
 * Acesso de gestão a um convite (anfitrião ou owner) com as features do pacote, para as
 * ações da Fase 7 (convidados, lembretes, galeria). O RLS volta a verificar cada escrita.
 */
export async function manageAccess(slug: string) {
  if (!/^[a-z0-9-]{1,63}$/.test(slug)) return null
  const access = await requireEventMember(slug, `/c/${slug}/admin`)
  if (!access.ok || access.role === 'viewer') return null
  const supabase = await createClient()
  const { data } = await supabase
    .from('events')
    .select('id, slug, settings, features, package:packages(features)')
    .eq('id', access.event.id)
    .single()
  if (!data) return null
  const features: Features = getEventFeatures(data.package?.features, data.features)
  return {
    supabase,
    role: access.role,
    event: {
      id: data.id,
      slug: data.slug,
      settings: (data.settings ?? {}) as Record<string, unknown>,
    },
    features,
  }
}
