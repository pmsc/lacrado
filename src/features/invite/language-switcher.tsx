'use client'

import { useSyncExternalStore } from 'react'

const NATIVE_NAMES: Record<string, string> = { pt: 'Português', en: 'English' }

function subscribe() {
  return () => {}
}

/**
 * Seletor de língua. Os links dependem do endereço (subdomínio `/en` ou `/c/<slug>/en`),
 * por isso são calculados no browser. O caminho sem língua corresponde a `pt`.
 */
export function LanguageSwitcher({
  locales,
  current,
  label,
}: {
  locales: string[]
  current: string
  label: string
}) {
  const pathname = useSyncExternalStore(
    subscribe,
    () => window.location.pathname,
    () => null,
  )
  const base = (pathname ?? '')
    .replace(/\/+$/, '')
    .replace(new RegExp(`/(${locales.join('|')})$`), '')

  return (
    <nav aria-label={label} className="lang-switcher">
      {locales.map((code) => {
        const href = code === 'pt' ? base || '/' : `${base}/${code}`
        const active = code === current
        return (
          <a
            key={code}
            href={pathname === null ? undefined : href}
            lang={code}
            hrefLang={code}
            aria-current={active ? 'page' : undefined}
            className={active ? 'is-active' : undefined}
          >
            {NATIVE_NAMES[code] ?? code.toUpperCase()}
          </a>
        )
      })}
    </nav>
  )
}
