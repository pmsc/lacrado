import { formatShortDate } from '@/features/invite/format'

import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { Section } from '../ui'
import { FormStatus } from './form-status.client'

/**
 * Formulário (RSVP, inscrição…). Nesta fase mostra o cartão do formulário com o prazo;
 * os campos e o envio das respostas chegam na Fase 3.
 */
export function FormBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'form'>>) {
  const { event, t, text, locale } = ctx
  const form = event.forms.find((f) => f.key === props.form_key)
  if (!form) return null
  const title = text(props.title) || text(form.title) || t('form.title')
  const closedNow = event.status === 'closed'

  return (
    <Section id={id} title={title} ornament={ctx.tokens.ornament}>
      <div className="card mx-auto max-w-md p-8">
        {form.closes_at ? (
          <p className="font-heading text-2xl">
            {t('form.deadline', { date: formatShortDate(form.closes_at, locale, event.timezone) })}
          </p>
        ) : null}
        {closedNow ? (
          <p className="mt-6 text-muted">{t('form.closed')}</p>
        ) : (
          <FormStatus closesAt={form.closes_at} open={t('form.soon')} closed={t('form.closed')} />
        )}
      </div>
    </Section>
  )
}
