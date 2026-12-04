import { describe, expect, it } from 'vitest'

import { resolveRequest, siteUrl } from '@/lib/hosts'
import { isValidSlug } from '@/lib/reserved-slugs'

const prod = { rootDomain: 'rsvpstudio.app' }
const dev = { rootDomain: 'localhost:3000' }

describe('resolveRequest — produção', () => {
  it('domínio raiz e www servem o site principal', () => {
    expect(resolveRequest('rsvpstudio.app', '/', prod)).toEqual({ type: 'root' })
    expect(resolveRequest('www.rsvpstudio.app', '/en', prod)).toEqual({ type: 'root' })
    expect(resolveRequest('RSVPSTUDIO.APP.', '/studio', prod)).toEqual({ type: 'root' })
  })

  it('subdomínio reescreve para o convite', () => {
    expect(resolveRequest('teresa-e-paulo.rsvpstudio.app', '/', prod)).toEqual({
      type: 'site',
      slug: 'teresa-e-paulo',
      pathname: '/sites/teresa-e-paulo/pt',
      basePath: '',
    })
    expect(resolveRequest('teresa-e-paulo.rsvpstudio.app', '/admin/login', prod)).toMatchObject({
      type: 'site',
      pathname: '/sites/teresa-e-paulo/admin/login',
    })
  })

  it('subdomínios reservados, inválidos ou multinível dão 404', () => {
    expect(resolveRequest('studio.rsvpstudio.app', '/', prod)).toEqual({ type: 'not-found' })
    expect(resolveRequest('api.rsvpstudio.app', '/', prod)).toEqual({ type: 'not-found' })
    expect(resolveRequest('-mau.rsvpstudio.app', '/', prod)).toEqual({ type: 'not-found' })
    expect(resolveRequest('a.b.rsvpstudio.app', '/', prod)).toEqual({ type: 'not-found' })
  })

  it('callback de auth e API passam em qualquer host', () => {
    expect(resolveRequest('ana.rsvpstudio.app', '/auth/confirm', prod)).toEqual({ type: 'root' })
    expect(resolveRequest('ana.rsvpstudio.app', '/api/health', prod)).toEqual({ type: 'root' })
  })

  it('/sites é interno e nunca é acessível diretamente', () => {
    expect(resolveRequest('rsvpstudio.app', '/sites/ana', prod)).toEqual({ type: 'not-found' })
    expect(resolveRequest('ana.rsvpstudio.app', '/sites/outro', prod)).toEqual({
      type: 'not-found',
    })
  })

  it('outros hosts são tratados como domínio personalizado', () => {
    expect(resolveRequest('casamento-ana.pt', '/', prod)).toEqual({
      type: 'custom-domain',
      host: 'casamento-ana.pt',
    })
  })
})

describe('resolveRequest — língua do convite no caminho', () => {
  it('sem língua = pt; /en e ficheiros do convite mantêm-se', () => {
    const at = (path: string) =>
      (resolveRequest('ana.rsvpstudio.app', path, prod) as { pathname: string }).pathname
    expect(at('/')).toBe('/sites/ana/pt')
    expect(at('/en')).toBe('/sites/ana/en')
    expect(at('/en/')).toBe('/sites/ana/en')
    expect(at('/pt')).toBe('/sites/ana/pt')
    expect(at('/fr')).toBe('/sites/ana/pt/fr')
    expect(at('/admin')).toBe('/sites/ana/admin')
  })

  it('também no fallback /c/<slug>', () => {
    expect(resolveRequest('lacrado.vercel.app', '/c/ana/en', prod)).toMatchObject({
      pathname: '/sites/ana/en',
      basePath: '/c/ana',
    })
  })
})

describe('resolveRequest — fallback por caminho (/c/<slug>)', () => {
  it('funciona no domínio raiz e em *.vercel.app', () => {
    expect(resolveRequest('lacrado.vercel.app', '/c/ana-e-rui', prod)).toEqual({
      type: 'site',
      slug: 'ana-e-rui',
      pathname: '/sites/ana-e-rui/pt',
      basePath: '/c/ana-e-rui',
    })
    expect(resolveRequest('rsvpstudio.app', '/c/ana-e-rui/admin', prod)).toMatchObject({
      pathname: '/sites/ana-e-rui/admin',
    })
  })

  it('slug inválido ou em falta dá 404', () => {
    expect(resolveRequest('rsvpstudio.app', '/c', prod)).toEqual({ type: 'not-found' })
    expect(resolveRequest('rsvpstudio.app', '/c/studio', prod)).toEqual({ type: 'not-found' })
  })

  it('hosts extra (SITE_URL) contam como principais', () => {
    expect(
      resolveRequest('lacrado-preview.example.com', '/', {
        ...prod,
        extraRootHosts: ['lacrado-preview.example.com'],
      }),
    ).toEqual({ type: 'root' })
  })
})

describe('resolveRequest — desenvolvimento', () => {
  it('localhost é o host principal', () => {
    expect(resolveRequest('localhost:3000', '/', dev)).toEqual({ type: 'root' })
    expect(resolveRequest('127.0.0.1:3000', '/studio', dev)).toEqual({ type: 'root' })
  })

  it('slug.localhost:3000 serve o convite', () => {
    expect(resolveRequest('teste.localhost:3000', '/', dev)).toMatchObject({
      type: 'site',
      slug: 'teste',
      pathname: '/sites/teste/pt',
    })
  })
})

describe('slugs', () => {
  it('valida formato e reservados', () => {
    expect(isValidSlug('teresa-e-paulo')).toBe(true)
    expect(isValidSlug('ab')).toBe(true)
    expect(isValidSlug('a')).toBe(false)
    expect(isValidSlug('Maiusculas')).toBe(false)
    expect(isValidSlug('fim-')).toBe(false)
    expect(isValidSlug('www')).toBe(false)
  })
})

describe('siteUrl', () => {
  it('usa subdomínio quando há domínio, senão o caminho', () => {
    expect(
      siteUrl('ana', {
        rootDomain: 'rsvpstudio.app',
        siteUrl: 'https://rsvpstudio.app',
        useSubdomain: true,
      }),
    ).toBe('https://ana.rsvpstudio.app')
    expect(
      siteUrl('ana', {
        rootDomain: 'rsvpstudio.app',
        siteUrl: 'https://lacrado.vercel.app/',
        useSubdomain: false,
      }),
    ).toBe('https://lacrado.vercel.app/c/ana')
  })
})
