import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { ButtonLink, Prose, Section } from '../ui'
import { CopyButton } from './copy-button.client'

export function GiftsBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'gifts'>>) {
  const d = ctx.event.details
  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
  const message = ctx.text(props.message) || ctx.text(d.gifts_message)
  const iban = props.iban ?? str(d.gifts_iban)
  const mbway = props.mbway ?? str(d.gifts_mbway)
  const listUrl = props.list_url ?? str(d.gifts_list_url)
  if (!message && !iban && !mbway && !listUrl) return null

  const rows = [
    iban ? { label: ctx.t('gifts.iban'), value: iban } : null,
    mbway ? { label: ctx.t('gifts.mbway'), value: mbway } : null,
  ].filter((r): r is { label: string; value: string } => r !== null)

  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('gifts.title')}
      ornament={ctx.tokens.ornament}
    >
      {message ? <Prose text={message} /> : null}
      {rows.length > 0 ? (
        <dl className="card mx-auto mt-8 max-w-md divide-y divide-[color:var(--c-accent)] p-2 text-left">
          {rows.map((row) => (
            <div key={row.label} className="p-4">
              <dt className="text-sm tracking-widest text-muted uppercase">{row.label}</dt>
              <dd className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-base break-all">{row.value}</span>
                <CopyButton
                  value={row.value}
                  label={ctx.t('gifts.copy')}
                  done={ctx.t('gifts.copied')}
                />
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {listUrl ? (
        <div className="mt-8">
          <ButtonLink href={listUrl} external>
            {ctx.t('gifts.list')}
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
