import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import type { CSSProperties, ReactNode } from 'react'

import type { BlockContext } from '@/features/blocks/context'
import { PageRenderer } from '@/features/blocks/renderer'
import { MemoriesSection } from '@/features/gallery/memories'
import { openPassword, unlockCookieName } from '@/features/events/password'
import { getUnlockedEvent } from '@/features/events/public'
import type { PublicEvent } from '@/features/events/schema'
import { cssRule, themeCssVariables } from '@/features/themes/css'
import { fontClassNames, fontVariable } from '@/features/themes/fonts'

import { BrandShell } from './brand-shell'
import { buildBlockContext, effectiveLocale, uiLocale } from './context'
import { bcp47 } from './format'
import { EndedNotice } from './ended-notice'
import { GuestGreeting, GuestProvider } from './guest.client'
import { LanguageSwitcher } from './language-switcher'
import { PasswordForm } from './password-form'
import { RevealOnScroll } from './reveal'

const ENDED_AFTER_START_MS = 12 * 60 * 60 * 1000

/**
 * Página de um convite desbloqueado: tema (CSS variables + fontes) e blocos.
 * `track` conta a visita e reconhece o link pessoal (desligado na pré-visualização do Studio).
 */
export async function InviteView({
  event,
  lang,
  track = true,
}: {
  event: PublicEvent
  lang: string
  track?: boolean
}) {
  const locale = effectiveLocale(event, lang)
  if (!locale) notFound()
  const ctx = await buildBlockContext(event, locale)
  const { t } = ctx
  const endsAt =
    event.ends_at ??
    (event.starts_at
      ? new Date(new Date(event.starts_at).getTime() + ENDED_AFTER_START_MS).toISOString()
      : null)

  return (
    <ThemedShell ctx={ctx}>
      <a href="#conteudo" className="skip-link">
        {t('hero.skip')}
      </a>
      {ctx.locales.length > 1 ? (
        <LanguageSwitcher locales={ctx.locales} current={locale} label={t('language.label')} />
      ) : null}
      {endsAt ? <EndedNotice endsAt={endsAt} text={t('state.ended')} /> : null}
      <GuestProvider slug={event.slug} track={track}>
        <main id="conteudo">
          <GuestGreeting template={t.raw('guest.greeting') as string} />
          <PageRenderer ctx={ctx} />
          {ctx.features.post_event_gallery ? <MemoriesSection ctx={ctx} /> : null}
        </main>
      </GuestProvider>
      <RevealOnScroll />
    </ThemedShell>
  )
}

/** Moldura com o tema do convite (CSS variables + fontes), sem os blocos. */
export function ThemedShell({ ctx, children }: { ctx: BlockContext; children: ReactNode }) {
  const { tokens } = ctx
  return (
    <>
      {/* Fundo do documento (overscroll) com a cor do tema. */}
      <style href={`tema-${ctx.event.slug}`} precedence="default">
        {cssRule('html', { background: tokens.colors.background, 'color-scheme': 'light dark' })}
      </style>
      <div
        lang={bcp47(ctx.locale)}
        className={`invite ${fontClassNames([tokens.fonts.heading, tokens.fonts.body])}`}
        style={themeCssVariables(tokens, fontVariable) as CSSProperties}
        data-texture={tokens.texture}
        data-button={tokens.buttonStyle}
        data-entrance={tokens.motion.entrance}
      >
        {children}
      </div>
    </>
  )
}

export async function passwordLabels(locale: string) {
  const t = await getTranslations({ locale: uiLocale(locale), namespace: 'invite.password' })
  return {
    title: t('title'),
    body: t('body'),
    label: t('label'),
    submit: t('submit'),
    submitting: t('submitting'),
    error: t('error'),
    rateLimited: t('rateLimited'),
  }
}

/** Convite com password: lê o cookie de acesso (por isso fica fora da cache). */
export async function LockedInvite({ slug, lang }: { slug: string; lang: string }) {
  const jar = await cookies()
  const password = openPassword(slug, jar.get(unlockCookieName(slug))?.value)
  const event = password ? await getUnlockedEvent(slug, password) : null
  if (event) return <InviteView event={event} lang={lang} />
  return (
    <BrandShell>
      <PasswordForm slug={slug} labels={await passwordLabels(lang)} />
    </BrandShell>
  )
}
