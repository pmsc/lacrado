import { beforeAll, describe, expect, it } from 'vitest'

import { effectiveLocale } from '@/features/invite/context'

describe('língua efetiva do convite', () => {
  const event = { locales: ['pt', 'en'], default_locale: 'pt', features: { max_locales: 2 } }
  it('usa a língua pedida se o convite a tiver', () => {
    expect(effectiveLocale(event, 'en')).toBe('en')
    expect(effectiveLocale(event, 'pt')).toBe('pt')
  })
  it('caminho sem língua num convite sem PT → língua por defeito', () => {
    expect(effectiveLocale({ locales: ['en'], default_locale: 'en' }, 'pt')).toBe('en')
  })
  it('língua acima do limite do pacote → null (404)', () => {
    expect(effectiveLocale({ ...event, features: { max_locales: 1 } }, 'en')).toBeNull()
  })
  it('língua que o convite não tem → null (404)', () => {
    expect(effectiveLocale({ locales: ['pt'], default_locale: 'pt' }, 'en')).toBeNull()
  })
})

describe('cookie de acesso a convites com password', () => {
  beforeAll(() => {
    process.env.SUPABASE_SERVICE_ROLE_KEY ??= 'sb_secret_teste_0123456789abcdef'
  })

  it('encripta e desencripta; recusa slug trocado ou valor adulterado', async () => {
    const { openPassword, sealPassword } = await import('@/features/events/password')
    const sealed = sealPassword('jantar-secreto', 'segredo')
    expect(sealed).not.toContain('segredo')
    expect(openPassword('jantar-secreto', sealed)).toBe('segredo')
    expect(openPassword('outro-convite', sealed)).toBeNull()
    expect(openPassword('jantar-secreto', `${sealed}x`)).toBeNull()
    expect(openPassword('jantar-secreto', 'lixo')).toBeNull()
    expect(openPassword('jantar-secreto', undefined)).toBeNull()
  })
})
