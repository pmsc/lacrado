import type { BlockComponentProps } from '../context'
import type { BlockProps } from '../props'
import { Section } from '../ui'

/** Campos de `details` que o bloco mostra por omissão (Workshop, Churrasco…). */
const DETAIL_KEYS = [
  { key: 'price', label: 'info.price' },
  { key: 'seats', label: 'info.seats' },
  { key: 'materials', label: 'info.materials' },
  { key: 'what_to_bring', label: 'info.whatToBring' },
] as const

export function InfoBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'info'>>) {
  const rows =
    props.items?.map((item) => ({ label: ctx.text(item.label), value: ctx.text(item.value) })) ??
    DETAIL_KEYS.flatMap(({ key, label }) => {
      const raw = ctx.event.details[key]
      const value = typeof raw === 'number' ? String(raw) : ctx.text(raw)
      return value.trim() ? [{ label: ctx.t(label), value }] : []
    })
  const visible = rows.filter((r) => r.label && r.value)
  if (visible.length === 0) return null

  return (
    <Section
      id={id}
      title={ctx.text(props.title) || ctx.t('info.title')}
      ornament={ctx.tokens.ornament}
    >
      <dl className="card mx-auto grid max-w-md gap-0 divide-y divide-[color:var(--c-accent)] p-2 text-left">
        {visible.map((row, i) => (
          <div key={i} className="p-4">
            <dt className="text-sm tracking-widest text-muted uppercase">{row.label}</dt>
            <dd className="mt-1 text-lg whitespace-pre-line">{row.value}</dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}
