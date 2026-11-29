import { pickLocalized } from '@/lib/i18n/localized'

import type { FieldDefinition } from './schema'

/**
 * Valor de uma resposta em texto legível (tabela do admin, exportações, emails):
 * opções pelo rótulo traduzido, checkbox em Sim/Não.
 */
export function formatAnswer(
  field: FieldDefinition,
  value: unknown,
  locale: string,
  yesNo: { yes: string; no: string },
): string {
  if (value === undefined || value === null || value === '') return ''
  const option = (v: unknown) => {
    const found = field.options?.find((o) => o.value === v)
    return found ? pickLocalized(found.label, locale) : String(v)
  }
  switch (field.type) {
    case 'select':
      return option(value)
    case 'multiselect':
      return Array.isArray(value) ? value.map(option).join(', ') : option(value)
    case 'checkbox':
      return value === true ? yesNo.yes : value === false ? yesNo.no : String(value)
    default:
      return typeof value === 'object' ? JSON.stringify(value) : String(value)
  }
}
