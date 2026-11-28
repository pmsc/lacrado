import { describe, expect, it } from 'vitest'

import { normalizeSupabaseUrl } from '@/lib/env/normalize'

describe('normalizeSupabaseUrl', () => {
  it('descarta caminhos como /rest/v1/', () => {
    expect(normalizeSupabaseUrl('https://abc.supabase.co/rest/v1/')).toBe('https://abc.supabase.co')
  })

  it('remove a barra final e os espaços', () => {
    expect(normalizeSupabaseUrl('https://abc.supabase.co/')).toBe('https://abc.supabase.co')
    expect(normalizeSupabaseUrl('  https://abc.supabase.co \n')).toBe('https://abc.supabase.co')
  })

  it('mantém a porta do Supabase local', () => {
    expect(normalizeSupabaseUrl('http://127.0.0.1:54321')).toBe('http://127.0.0.1:54321')
  })
})
