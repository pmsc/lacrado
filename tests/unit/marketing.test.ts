import { describe, expect, it } from 'vitest'

import { leadSchema } from '@/features/marketing/lead-schema'
import { localizedPath, robotsTxt, sitemapEntries, MARKETING_PAGES } from '@/features/marketing/seo'

describe('localizedPath', () => {
  it('PT sem prefixo, EN em /en', () => {
    expect(localizedPath('/', 'pt')).toBe('/')
    expect(localizedPath('/', 'en')).toBe('/en')
    expect(localizedPath('/pacotes', 'pt')).toBe('/pacotes')
    expect(localizedPath('/pacotes', 'en')).toBe('/en/pacotes')
  })
})

describe('robotsTxt', () => {
  it('no host principal indexa o site, sem Studio/API/convites, e aponta o sitemap', () => {
    const txt = robotsTxt(true, 'https://rsvpstudio.app/')
    expect(txt).toContain('Allow: /\n')
    for (const p of ['/studio', '/auth', '/api', '/c/', '/sites'])
      expect(txt).toContain(`Disallow: ${p}\n`)
    expect(txt).toContain('Allow: /api/og/')
    expect(txt).toContain('Sitemap: https://rsvpstudio.app/sitemap.xml')
  })
  it('nos convites (outros hosts) não deixa indexar nada além das imagens OG', () => {
    expect(robotsTxt(false, 'https://rsvpstudio.app')).toBe(
      'User-agent: *\nAllow: /api/og/\nDisallow: /\n',
    )
  })
})

describe('sitemapEntries', () => {
  it('cada página em PT e EN com hreflang', () => {
    const entries = sitemapEntries('https://rsvpstudio.app')
    expect(entries).toHaveLength(MARKETING_PAGES.length * 2)
    expect(entries[0]).toMatchObject({
      url: 'https://rsvpstudio.app',
      alternates: {
        languages: { 'pt-PT': 'https://rsvpstudio.app', en: 'https://rsvpstudio.app/en' },
      },
    })
    expect(entries.map((e) => e.url)).toContain('https://rsvpstudio.app/en/contacto')
  })
})

describe('leadSchema', () => {
  const base = {
    name: 'Joana',
    email: 'joana@example.com',
    message: 'Casamento em Sintra',
    locale: 'pt',
  }
  it('aceita o mínimo e os opcionais válidos', () => {
    expect(leadSchema.safeParse(base).success).toBe(true)
    expect(
      leadSchema.safeParse({
        ...base,
        phone: '+351 912 345 678',
        eventType: 'casamento',
        eventDate: '2027-09-18',
        package: 'premium',
      }).success,
    ).toBe(true)
  })
  it('recusa email, pacote, data e telemóvel inválidos', () => {
    for (const bad of [
      { email: 'não-é-email' },
      { package: 'ouro' },
      { eventDate: '18/09/2027' },
      { phone: 'liga-me' },
      { message: 'oi' },
    ]) {
      expect(leadSchema.safeParse({ ...base, ...bad }).success, JSON.stringify(bad)).toBe(false)
    }
  })
})
