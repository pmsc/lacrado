import 'server-only'

import { createClient } from '@supabase/supabase-js'
import { cacheLife, cacheTag } from 'next/cache'

import { themeTokensSchema, type ThemeTokens } from '@/features/themes/schema'
import { clientEnv } from '@/lib/env/client'
import { getEventFeatures, type Features } from '@/lib/features'
import type { Database } from '@/types/database'

/**
 * Catálogo público para o site (pacotes, tipos e temas ativos), lido com a chave
 * pública e sem sessão — o RLS só devolve o que é público. Em cache (as páginas do
 * site ficam estáticas); o Studio invalida com `updateTag('catalogo')`.
 */
export const CATALOG_TAG = 'catalogo'

function publicClient() {
  return createClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    },
  )
}

export type PublicPackage = {
  slug: string
  name: Record<string, string>
  description: Record<string, string>
  priceLabel: Record<string, string>
  priceCents: number | null
  onlineMonths: number
  revisionRounds: number | null
  features: Features
}

export type PublicThemeGroup = {
  slug: string
  name: Record<string, string>
  themes: { slug: string; name: Record<string, string>; tokens: ThemeTokens }[]
}

export async function getPublicCatalog() {
  'use cache'
  cacheTag(CATALOG_TAG)
  cacheLife('hours')
  const supabase = publicClient()
  const [{ data: packages }, { data: types }, { data: themes }] = await Promise.all([
    supabase
      .from('packages')
      .select(
        'slug, name, description, price_cents, price_label, features, online_months, revision_rounds, sort_order',
      )
      .order('sort_order'),
    supabase.from('event_types').select('id, slug, name, sort_order').order('sort_order'),
    supabase
      .from('themes')
      .select('slug, name, event_type_id, tokens, sort_order')
      .order('sort_order'),
  ])
  return {
    packages: (packages ?? []).map((p): PublicPackage => ({
      slug: p.slug,
      name: p.name as Record<string, string>,
      description: (p.description ?? {}) as Record<string, string>,
      priceLabel: (p.price_label ?? {}) as Record<string, string>,
      priceCents: p.price_cents,
      onlineMonths: p.online_months,
      revisionRounds: p.revision_rounds,
      features: getEventFeatures(p.features, {}),
    })),
    eventTypes: (types ?? []).map((t) => ({
      slug: t.slug,
      name: t.name as Record<string, string>,
    })),
    themeGroups: (types ?? [])
      .map((t): PublicThemeGroup => ({
        slug: t.slug,
        name: t.name as Record<string, string>,
        themes: (themes ?? []).flatMap((th) => {
          const tokens = themeTokensSchema.safeParse(th.tokens)
          return th.event_type_id === t.id && tokens.success
            ? [{ slug: th.slug, name: th.name as Record<string, string>, tokens: tokens.data }]
            : []
        }),
      }))
      .filter((g) => g.themes.length > 0),
  }
}
