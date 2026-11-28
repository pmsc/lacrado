import { describe, expect, it } from 'vitest'

import en from '../../messages/en.json'
import pt from '../../messages/pt.json'

function keys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object'
      ? keys(v as Record<string, unknown>, `${prefix}${k}.`)
      : [`${prefix}${k}`],
  )
}

describe('mensagens i18n', () => {
  it('pt e en têm exatamente as mesmas chaves', () => {
    expect(keys(en).sort()).toEqual(keys(pt).sort())
  })
})
