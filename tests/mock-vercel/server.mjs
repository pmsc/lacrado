// Mock da Vercel Domains API para os testes e2e (Fase 6). Só os endpoints que a app usa,
// com as formas de resposta do OpenAPI oficial. Estado em memória.
//   POST /__mock/verify?domain=x  → o domínio (e o www) passa a verificado e bem configurado
//   POST /__mock/reset            → limpa tudo
//   GET  /__mock/state            → estado (depuração)
import { createServer } from 'node:http'

const PORT = Number(process.env.MOCK_VERCEL_PORT ?? 4010)
const TOKEN = process.env.MOCK_VERCEL_TOKEN ?? 'test'
/** name → { name, apexName, projectId, verified, configured, redirect } */
const domains = new Map()

const apexOf = (name) => name.split('.').slice(-2).join('.')

function view(d) {
  return {
    name: d.name,
    apexName: d.apexName,
    projectId: d.projectId,
    redirect: d.redirect ?? null,
    redirectStatusCode: d.redirect ? 308 : null,
    verified: d.verified,
    createdAt: d.createdAt,
    updatedAt: Date.now(),
    ...(d.verified
      ? {}
      : {
          verification: [
            {
              type: 'TXT',
              domain: `_vercel.${d.apexName}`,
              value: `vc-domain-verify=${d.name},mock${d.createdAt}`,
              reason: 'pending_domain_verification',
            },
          ],
        }),
  }
}

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}
const fail = (res, status, code, message) => send(res, status, { error: { code, message } })

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  return raw ? JSON.parse(raw) : {}
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`)
  const path = url.pathname

  if (path === '/__mock/reset' && req.method === 'POST') {
    domains.clear()
    return send(res, 200, { ok: true })
  }
  if (path === '/__mock/state') return send(res, 200, [...domains.values()])
  if (path === '/__mock/verify' && req.method === 'POST') {
    const name = url.searchParams.get('domain') ?? ''
    for (const d of domains.values()) {
      if (d.name === name || d.name === `www.${name}`)
        Object.assign(d, { verified: true, configured: true })
    }
    return send(res, 200, { ok: true })
  }

  if (req.headers.authorization !== `Bearer ${TOKEN}`)
    return fail(res, 403, 'forbidden', 'Not authorized')

  let m
  if ((m = path.match(/^\/v10\/projects\/([^/]+)\/domains$/)) && req.method === 'POST') {
    const body = await readJson(req)
    const name = String(body.name ?? '').toLowerCase()
    if (!name) return fail(res, 400, 'bad_request', 'Missing name')
    if (domains.has(name)) {
      return fail(
        res,
        409,
        'domain_already_in_use',
        `Cannot add ${name} since it's already in use by your account.`,
      )
    }
    const d = {
      name,
      apexName: apexOf(name),
      projectId: m[1],
      verified: false,
      configured: false,
      redirect: body.redirect ?? null,
      createdAt: Date.now(),
    }
    domains.set(name, d)
    return send(res, 200, view(d))
  }
  if ((m = path.match(/^\/v9\/projects\/([^/]+)\/domains\/([^/]+)(\/verify)?$/))) {
    const d = domains.get(decodeURIComponent(m[2]))
    if (!d) return fail(res, 404, 'not_found', 'The domain was not found')
    if (m[3] && req.method === 'POST') {
      if (!d.verified) return fail(res, 400, 'missing_txt_record', 'Domain is not verified yet')
      return send(res, 200, view(d))
    }
    if (req.method === 'GET') return send(res, 200, view(d))
    if (req.method === 'DELETE') {
      domains.delete(d.name)
      return send(res, 200, {})
    }
  }
  if ((m = path.match(/^\/v6\/domains\/([^/]+)\/config$/)) && req.method === 'GET') {
    const d = domains.get(decodeURIComponent(m[1]))
    return send(res, 200, {
      configuredBy: d?.configured ? (d.name === d.apexName ? 'A' : 'CNAME') : null,
      acceptedChallenges: ['http-01'],
      misconfigured: !d?.configured,
      recommendedIPv4: [{ rank: 1, value: ['76.76.21.21'] }],
      recommendedCNAME: [{ rank: 1, value: 'cname.vercel-dns.com.' }],
    })
  }
  return fail(res, 404, 'not_found', `No mock for ${req.method} ${path}`)
})

server.listen(PORT, '127.0.0.1', () => console.log(`mock-vercel em http://127.0.0.1:${PORT}`))
