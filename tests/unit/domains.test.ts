import { describe, expect, it, vi } from 'vitest'

import {
  alertsToNotify,
  apexOf,
  checkDomain,
  dnsInstructions,
  domainAlerts,
  normalizeDomain,
  statusFromVercel,
} from '@/features/domains/logic'
import { createCustomDomainResolver, FOUND_TTL_MS, MISSING_TTL_MS } from '@/lib/custom-domains'
import { resolveRequest } from '@/lib/hosts'
import { createVercelDomains, VercelApiError } from '@/lib/vercel/domains-api'

describe('normalizeDomain / checkDomain', () => {
  it('limpa protocolo, caminho, porta e maiúsculas', () => {
    expect(normalizeDomain(' https://WWW.Exemplo.PT/convite?x=1 ')).toBe('www.exemplo.pt')
    expect(normalizeDomain('exemplo.pt.')).toBe('exemplo.pt')
  })
  it('aceita domínios válidos e recusa os da plataforma', () => {
    expect(checkDomain('TeresaEPaulo.pt', 'rsvpstudio.app')).toEqual({
      ok: true,
      domain: 'teresaepaulo.pt',
    })
    expect(checkDomain('convite.ana.com.pt', 'rsvpstudio.app').ok).toBe(true)
    expect(checkDomain('sem-ponto', 'rsvpstudio.app')).toEqual({ ok: false, error: 'invalid' })
    expect(checkDomain('-mau.pt', 'rsvpstudio.app')).toEqual({ ok: false, error: 'invalid' })
    expect(checkDomain('ana.rsvpstudio.app', 'rsvpstudio.app')).toEqual({
      ok: false,
      error: 'reserved',
    })
    expect(checkDomain('rsvpstudio.app', 'rsvpstudio.app')).toEqual({
      ok: false,
      error: 'reserved',
    })
    expect(checkDomain('x.vercel.app', 'rsvpstudio.app')).toEqual({ ok: false, error: 'reserved' })
  })
  it('apexOf conhece sufixos de dois níveis', () => {
    expect(apexOf('convite.ana.pt')).toBe('ana.pt')
    expect(apexOf('www.loja.com.pt')).toBe('loja.com.pt')
    expect(apexOf('ana.pt')).toBe('ana.pt')
  })
})

describe('dnsInstructions', () => {
  it('apex → registo A; sem resposta da Vercel usa os valores por defeito', () => {
    expect(dnsInstructions('ana.pt')).toEqual([
      { type: 'A', name: '@', value: '76.76.21.21', purpose: 'routing' },
    ])
  })
  it('subdomínio → CNAME com o nome relativo, e TXT de verificação pedido pela Vercel', () => {
    const records = dnsInstructions('convite.ana.pt', {
      project: {
        name: 'convite.ana.pt',
        apexName: 'ana.pt',
        verified: false,
        verification: [
          { type: 'TXT', domain: '_vercel.ana.pt', value: 'vc-domain-verify=abc', reason: 'x' },
        ],
      },
      config: {
        misconfigured: true,
        recommendedCNAME: [{ rank: 1, value: 'abc.vercel-dns-017.com.' }],
      },
    })
    expect(records).toEqual([
      { type: 'CNAME', name: 'convite', value: 'abc.vercel-dns-017.com', purpose: 'routing' },
      { type: 'TXT', name: '_vercel', value: 'vc-domain-verify=abc', purpose: 'verification' },
    ])
  })
  it('usa o IP recomendado de melhor rank', () => {
    const [a] = dnsInstructions('ana.pt', {
      config: {
        misconfigured: true,
        recommendedIPv4: [
          { rank: 2, value: ['1.1.1.1'] },
          { rank: 1, value: ['216.198.79.1'] },
        ],
      },
    })
    expect(a?.value).toBe('216.198.79.1')
  })
})

describe('statusFromVercel', () => {
  const project = { name: 'ana.pt', apexName: 'ana.pt', verified: true }
  it('ativo só com verificação e DNS bem configurado', () => {
    expect(statusFromVercel(project, { misconfigured: false })).toBe('active')
    expect(statusFromVercel(project, { misconfigured: true })).toBe('verifying')
    expect(statusFromVercel({ ...project, verified: false }, { misconfigured: false })).toBe(
      'verifying',
    )
    expect(statusFromVercel(project, null)).toBe('verifying')
  })
})

describe('domainAlerts / alertsToNotify', () => {
  const today = '2027-01-10'
  it('avisa renovações a ≤ 30 dias (ou em atraso) e fins de período incluído próximos', () => {
    const alerts = domainAlerts(
      [
        { domain: 'a.pt', renews_at: '2027-01-20', included_until: null },
        { domain: 'b.pt', renews_at: '2027-03-01', included_until: '2027-02-05' },
        { domain: 'c.pt', renews_at: '2027-01-03', included_until: '2026-10-01' },
        { domain: 'd.pt', renews_at: null, included_until: null },
      ],
      today,
    )
    expect(alerts).toEqual([
      { domain: 'c.pt', kind: 'renewal', date: '2027-01-03', days: -7 },
      { domain: 'a.pt', kind: 'renewal', date: '2027-01-20', days: 10 },
      { domain: 'b.pt', kind: 'included_end', date: '2027-02-05', days: 26 },
    ])
  })
  it('o email só sai nos marcos (30, 14, 7, 3, 1, 0) e, em atraso, uma vez por semana', () => {
    const at = (days: number) => ({ domain: 'x.pt', kind: 'renewal' as const, date: '', days })
    expect(
      alertsToNotify([at(30), at(29), at(7), at(0), at(-7), at(-8)]).map((a) => a.days),
    ).toEqual([30, 7, 0, -7])
  })
})

describe('createVercelDomains', () => {
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })
  it('envia token, teamId e o corpo esperado', async () => {
    const fetchMock = vi.fn(async () => ok({ name: 'ana.pt', apexName: 'ana.pt', verified: true }))
    const api = createVercelDomains(
      { token: 'tok', projectId: 'prj_1', teamId: 'team_9', baseUrl: 'https://api.test' },
      fetchMock as unknown as typeof fetch,
    )
    await api.addProjectDomain('www.ana.pt', { redirect: 'ana.pt' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit]
    expect(String(url)).toBe('https://api.test/v10/projects/prj_1/domains?teamId=team_9')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    expect(JSON.parse(init.body as string)).toEqual({
      name: 'www.ana.pt',
      redirect: 'ana.pt',
      redirectStatusCode: 308,
    })
    await api.getDomainConfig('ana.pt')
    expect(String((fetchMock.mock.calls[1] as unknown as [URL])[0])).toBe(
      'https://api.test/v6/domains/ana.pt/config?teamId=team_9&projectIdOrName=prj_1',
    )
  })
  it('converte erros da Vercel em VercelApiError', async () => {
    const api = createVercelDomains(
      { token: 't', projectId: 'p' },
      (async () =>
        new Response(
          JSON.stringify({ error: { code: 'domain_already_in_use', message: 'em uso' } }),
          {
            status: 409,
          },
        )) as unknown as typeof fetch,
    )
    await expect(api.addProjectDomain('ana.pt')).rejects.toMatchObject({
      status: 409,
      code: 'domain_already_in_use',
    })
    await expect(api.addProjectDomain('ana.pt')).rejects.toBeInstanceOf(VercelApiError)
  })
})

describe('createCustomDomainResolver', () => {
  it('guarda em cache (60 s encontrado, 30 s não encontrado) e junta pedidos simultâneos', async () => {
    let now = 0
    const fetcher = vi.fn(async (host: string) =>
      host === 'ana.pt' ? { slug: 'ana', redirectTo: null } : null,
    )
    const resolve = createCustomDomainResolver(fetcher, () => now)
    await Promise.all([resolve('ANA.pt'), resolve('ana.pt')])
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(await resolve('nada.pt')).toBeNull()
    now = MISSING_TTL_MS + 1
    await resolve('nada.pt')
    await resolve('ana.pt')
    expect(fetcher).toHaveBeenCalledTimes(3) // nada.pt expirou; ana.pt ainda não
    now = FOUND_TTL_MS + 1
    await resolve('ana.pt')
    expect(fetcher).toHaveBeenCalledTimes(4)
  })
  it('um erro não fica em cache', async () => {
    const fetcher = vi
      .fn<(host: string) => Promise<{ slug: string; redirectTo: null } | null>>()
      .mockRejectedValueOnce(new Error('bd em baixo'))
      .mockResolvedValue({ slug: 'ana', redirectTo: null })
    const resolve = createCustomDomainResolver(fetcher)
    expect(await resolve('ana.pt')).toBeNull()
    expect(await resolve('ana.pt')).toEqual({ slug: 'ana', redirectTo: null })
  })
})

describe('resolveRequest (domínios personalizados)', () => {
  const config = { rootDomain: 'rsvpstudio.app' }
  it('qualquer outro host é um domínio personalizado; /api é partilhado', () => {
    expect(resolveRequest('teresaepaulo.pt', '/', config)).toEqual({
      type: 'custom-domain',
      host: 'teresaepaulo.pt',
    })
    expect(resolveRequest('teresaepaulo.pt', '/api/og/teresa', config)).toEqual({ type: 'root' })
    expect(resolveRequest('teresaepaulo.pt', '/sites/x', config)).toEqual({ type: 'not-found' })
  })
})
