import type { ComponentType } from 'react'

import { CalendarBlock } from './components/calendar'
import { DressCodeBlock, StoryBlock, TextBlock } from './components/content'
import { CountdownBlock } from './components/countdown'
import { EnvelopeBlock } from './components/envelope'
import { FooterBlock } from './components/footer'
import { FormBlock } from './components/form'
import { GalleryBlock } from './components/gallery'
import { GiftsBlock } from './components/gifts'
import { HeroBlock } from './components/hero'
import { InfoBlock } from './components/info'
import { AccommodationBlock, ContactsBlock, FaqBlock } from './components/lists'
import { PeopleBlock } from './components/people'
import { ScheduleBlock } from './components/schedule'
import { VenueBlock } from './components/venue'
import type { BlockComponentProps } from './context'
import { blockEditorFields, blockPropsSchemas, type BlockProps } from './props'
import type { BlockType } from './schema'

/**
 * Registo de blocos: para cada tipo, o schema do conteúdo, o componente e os campos
 * do editor. Para criar um bloco novo: juntar o tipo a BLOCK_TYPES (schema.ts), o
 * schema e os campos a props.ts e o componente aqui.
 */
type Registry = {
  [T in BlockType]: {
    propsSchema: (typeof blockPropsSchemas)[T]
    editorFields: (typeof blockEditorFields)[T]
    Component: ComponentType<BlockComponentProps<BlockProps<T>>>
  }
}

const components: { [T in BlockType]: Registry[T]['Component'] } = {
  hero: HeroBlock,
  envelope: EnvelopeBlock,
  countdown: CountdownBlock,
  story: StoryBlock,
  schedule: ScheduleBlock,
  venue: VenueBlock,
  dress_code: DressCodeBlock,
  accommodation: AccommodationBlock,
  gifts: GiftsBlock,
  gallery: GalleryBlock,
  faq: FaqBlock,
  contacts: ContactsBlock,
  form: FormBlock,
  calendar: CalendarBlock,
  text: TextBlock,
  people: PeopleBlock,
  info: InfoBlock,
  footer: FooterBlock,
}

export const blockRegistry = Object.fromEntries(
  (Object.keys(components) as BlockType[]).map((type) => [
    type,
    {
      propsSchema: blockPropsSchemas[type],
      editorFields: blockEditorFields[type],
      Component: components[type],
    },
  ]),
) as Registry
