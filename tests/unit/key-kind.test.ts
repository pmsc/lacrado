import { describe, expect, it } from 'vitest'

import { classifyPublicKey } from '@/lib/health/key-kind'

function fakeJwt(role: string) {
  const enc = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  return `${enc({ alg: 'HS256', typ: 'JWT' })}.${enc({ role, iss: 'supabase' })}.assinatura`
}

describe('classifyPublicKey', () => {
  it('reconhece as chaves novas', () => {
    expect(classifyPublicKey('sb_publishable_abc123')).toBe('publishable')
    expect(classifyPublicKey('sb_secret_abc123')).toBe('secret')
  })

  it('reconhece as chaves legadas pela role do JWT', () => {
    expect(classifyPublicKey(fakeJwt('anon'))).toBe('legacy-anon')
    expect(classifyPublicKey(fakeJwt('service_role'))).toBe('legacy-service-role')
  })

  it('devolve unknown para outra coisa', () => {
    expect(classifyPublicKey('qualquer-coisa-aleatoria')).toBe('unknown')
  })
})
