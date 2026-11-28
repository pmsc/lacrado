import { describe, expect, it } from 'vitest'

import { loginPathFor, loginUrl, safeNext } from '@/lib/auth/paths'

describe('safeNext', () => {
  it('aceita caminhos relativos', () => {
    expect(safeNext('/studio')).toBe('/studio')
    expect(safeNext('/c/ana/admin?tab=1')).toBe('/c/ana/admin?tab=1')
  })

  it('rejeita redirecionamentos para fora do site', () => {
    for (const bad of ['//evil.com', 'https://evil.com', '/\\evil.com', 'evil', '', null, 42]) {
      expect(safeNext(bad, '/x')).toBe('/x')
    }
  })
})

describe('loginPathFor', () => {
  it('admin de convite (subdomínio e /c/) usa o login do convite', () => {
    expect(loginPathFor('/admin')).toBe('/admin/login')
    expect(loginPathFor('/admin/respostas')).toBe('/admin/login')
    expect(loginPathFor('/c/ana-e-rui/admin')).toBe('/c/ana-e-rui/admin/login')
  })

  it('o resto usa o login do Studio', () => {
    expect(loginPathFor('/studio')).toBe('/auth/login')
    expect(loginPathFor('/administrador')).toBe('/auth/login')
  })

  it('loginUrl inclui o destino', () => {
    expect(loginUrl('/studio')).toBe('/auth/login?next=%2Fstudio')
  })
})
