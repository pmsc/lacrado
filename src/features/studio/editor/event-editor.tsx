'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'

import { Button } from '@/components/ui/button'
import type { StudioDomain } from '@/features/domains/data'
import { DomainPanel } from '@/features/domains/domain-panel'
import { GalleryManager, type ManagedPhoto } from '@/features/gallery/gallery-manager'
import type { FieldDefinition } from '@/features/forms/schema'

import type { EditorEvent, StudioTheme } from '../data'
import { BasicsTab } from './basics-tab'
import { BlocksTab } from './blocks-tab'
import { DetailsTab } from './details-tab'
import { FormsTab } from './forms-tab'
import { PeopleTab, type MemberRow, type ClientOption } from './people-tab'
import { PublishTab } from './publish-tab'
import { ThemeTab } from './theme-tab'
import type { SaveStatus } from './use-autosave'

export type EditorCatalog = {
  typeName: string
  typeFields: FieldDefinition[]
  themes: StudioTheme[]
  packages: { id: string; slug: string; name: Record<string, string>; maxLocales: number | null }[]
}

const TABS = [
  'basics',
  'details',
  'blocks',
  'theme',
  'forms',
  'people',
  'domain',
  'gallery',
  'publish',
] as const
type Tab = (typeof TABS)[number]

export function SaveIndicator({ status }: { status: SaveStatus }) {
  const t = useTranslations('studio.editor')
  if (status.state === 'idle') return null
  return (
    <p
      role="status"
      className={`text-xs ${status.state === 'error' ? 'font-medium text-destructive' : 'text-muted-foreground'}`}
      data-testid="save-status"
    >
      {status.state === 'saving'
        ? t('saving')
        : status.state === 'saved'
          ? t('saved')
          : `${t('saveError')}: ${status.error ?? ''}`}
    </p>
  )
}

/** Editor do convite (Studio): separadores à esquerda, pré-visualização ao vivo à direita. */
export function EventEditor({
  event,
  catalog,
  members,
  clients,
  publicUrl,
  domains,
  photos,
}: {
  event: EditorEvent
  catalog: EditorCatalog
  members: MemberRow[]
  clients: ClientOption[]
  publicUrl: string
  domains: { list: StudioDomain[]; vercelConfigured: boolean }
  photos: ManagedPhoto[]
}) {
  const t = useTranslations('studio.editor')
  const tGallery = useTranslations('admin.gallery')
  // `?separador=domain` abre um separador diretamente (ex.: a partir da página Domínios).
  const requested = useSearchParams().get('separador')
  const [tab, setTab] = useState<Tab>(
    TABS.includes(requested as Tab) ? (requested as Tab) : 'details',
  )
  const [version, setVersion] = useState(0)
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile')
  const [lang, setLang] = useState(event.defaultLocale)
  const [locales, setLocales] = useState(event.locales)
  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/studio" className="text-sm text-muted-foreground hover:underline">
            ← {t('back')}
          </Link>
          <a href={publicUrl} target="_blank" rel="noopener" className="text-sm hover:underline">
            {t('openPublic')} ↗
          </a>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{catalog.typeName}</p>
          <h1 className="font-serif text-3xl font-semibold" data-testid="editor-title">
            {event.title}
          </h1>
        </div>
        <div role="tablist" aria-label={event.title} className="flex flex-wrap gap-1 border-b">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`painel-${id}`}
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${tab === id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
            >
              {t(`tabs.${id}`)}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id={`painel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="space-y-4"
        >
          {tab === 'basics' ? (
            <BasicsTab
              event={event}
              packages={catalog.packages}
              onSaved={reload}
              onLocales={setLocales}
            />
          ) : null}
          {tab === 'details' ? (
            <DetailsTab
              event={event}
              fields={catalog.typeFields}
              locales={locales}
              onSaved={reload}
            />
          ) : null}
          {tab === 'blocks' ? <BlocksTab event={event} locales={locales} onSaved={reload} /> : null}
          {tab === 'theme' ? (
            <ThemeTab event={event} themes={catalog.themes} onSaved={reload} />
          ) : null}
          {tab === 'forms' ? <FormsTab event={event} onSaved={reload} /> : null}
          {tab === 'people' ? (
            <PeopleTab event={event} members={members} clients={clients} />
          ) : null}
          {tab === 'domain' ? (
            <DomainPanel
              eventId={event.id}
              domains={domains.list}
              vercelConfigured={domains.vercelConfigured}
              included={event.features.custom_domain}
            />
          ) : null}
          {tab === 'gallery' ? (
            event.features.post_event_gallery ? (
              <GalleryManager slug={event.slug} photos={photos} />
            ) : (
              <p className="text-sm text-muted-foreground">{tGallery('upgrade')}</p>
            )
          ) : null}
          {tab === 'publish' ? (
            <PublishTab event={event} publicUrl={publicUrl} onSaved={reload} />
          ) : null}
        </div>
      </div>

      <aside
        className="min-w-0 space-y-2 xl:sticky xl:top-4 xl:self-start"
        aria-label={t('preview')}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t('preview')}</h2>
          <div className="flex flex-wrap items-center gap-1">
            {locales.length > 1
              ? locales.map((l) => (
                  <Button
                    key={l}
                    type="button"
                    size="sm"
                    variant={lang === l ? 'default' : 'outline'}
                    onClick={() => setLang(l)}
                  >
                    {l.toUpperCase()}
                  </Button>
                ))
              : null}
            <Button
              type="button"
              size="sm"
              variant={device === 'mobile' ? 'default' : 'outline'}
              onClick={() => setDevice('mobile')}
            >
              {t('mobile')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={device === 'desktop' ? 'default' : 'outline'}
              onClick={() => setDevice('desktop')}
            >
              {t('desktop')}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={reload}>
              {t('reload')}
            </Button>
          </div>
        </div>
        <div
          className={`mx-auto overflow-hidden rounded-xl border bg-white shadow-sm ${device === 'mobile' ? 'max-w-[400px]' : 'w-full'}`}
        >
          <iframe
            key={`${version}-${lang}`}
            title={t('preview')}
            src={`/studio/pre-visualizar/${event.id}/${lang}?v=${version}`}
            className="h-[78vh] w-full border-0"
            data-testid="studio-preview"
          />
        </div>
      </aside>
    </div>
  )
}
