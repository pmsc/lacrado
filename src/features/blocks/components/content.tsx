import type { BlockComponentProps, BlockContext } from '../context'
import type { BlockProps } from '../props'
import { Prose, Section } from '../ui'

/** Blocos de texto: história, texto livre e dress code. Escondem-se se não houver texto. */
function TextSection({
  id,
  title,
  body,
  ctx,
}: {
  id: string
  title: string
  body: string
  ctx: BlockContext
}) {
  if (!body.trim()) return null
  return (
    <Section id={id} title={title} ornament={ctx.tokens.ornament}>
      <Prose text={body} />
    </Section>
  )
}

export function StoryBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'story'>>) {
  return (
    <TextSection
      id={id}
      ctx={ctx}
      title={ctx.text(props.title) || ctx.t('story.title')}
      body={ctx.text(props.text) || ctx.text(ctx.event.details.story)}
    />
  )
}

export function TextBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'text'>>) {
  const body = ctx.text(props.text) || ctx.text(ctx.event.details.intro)
  if (!body.trim()) return null
  const title = ctx.text(props.title)
  return (
    <Section id={id} title={title || undefined}>
      <Prose text={body} />
    </Section>
  )
}

export function DressCodeBlock({ id, props, ctx }: BlockComponentProps<BlockProps<'dress_code'>>) {
  return (
    <TextSection
      id={id}
      ctx={ctx}
      title={ctx.text(props.title) || ctx.t('dressCode.title')}
      body={ctx.text(props.text) || ctx.text(ctx.event.details.dress_code)}
    />
  )
}
