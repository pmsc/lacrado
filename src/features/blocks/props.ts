import { z } from 'zod'

import type { FieldSchema } from '@/features/forms/schema'

import type { BlockType } from './schema'
import { locationSchema, textValueSchema } from './values'

/**
 * Conteúdo de cada bloco (`events.blocks[].props`) e campos do editor (Studio, Fase 4).
 *
 * Todos os campos são opcionais: por omissão os blocos leem os dados do evento
 * (`events.details`, preenchidos pelo formulário do tipo de evento). As props servem
 * para sobrepor títulos/textos ou dar conteúdo a blocos sem campo em `details`.
 */

const title = textValueSchema.optional()

const scheduleItem = z.object({
  time: z.string().optional(),
  title: textValueSchema,
  description: textValueSchema.optional(),
})

const accommodationItem = z.object({
  name: z.string().min(1),
  url: z.url().optional(),
  notes: textValueSchema.optional(),
})

const faqItem = z.object({ question: textValueSchema, answer: textValueSchema })

const contactItem = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
  email: z.email().optional(),
})

const galleryImage = z.object({
  src: z.string().min(1),
  alt: textValueSchema.optional(),
})

const personItem = z.object({
  name: z.string().min(1),
  role: textValueSchema.optional(),
  bio: textValueSchema.optional(),
  photo: z.string().optional(),
})

const infoItem = z.object({ label: textValueSchema, value: textValueSchema })

const venueItem = locationSchema.extend({
  label: textValueSchema.optional(),
  time: z.string().optional(),
})

export const blockPropsSchemas = {
  hero: z.object({
    kicker: title,
    title,
    subtitle: title,
    image: z.string().optional(),
  }),
  envelope: z.object({
    /** Por omissão usa o estilo do tema (`motion.envelope`). */
    style: z.enum(['seal', 'envelope']).optional(),
    monogram: z.string().max(3).optional(),
  }),
  countdown: z.object({ title }),
  story: z.object({ title, text: textValueSchema.optional() }),
  schedule: z.object({ title, items: z.array(scheduleItem).optional() }),
  venue: z.object({ title, locations: z.array(venueItem).optional() }),
  dress_code: z.object({ title, text: textValueSchema.optional() }),
  accommodation: z.object({ title, items: z.array(accommodationItem).optional() }),
  gifts: z.object({
    title,
    message: textValueSchema.optional(),
    iban: z.string().optional(),
    mbway: z.string().optional(),
    list_url: z.url().optional(),
  }),
  gallery: z.object({ title, images: z.array(galleryImage).optional() }),
  faq: z.object({ title, items: z.array(faqItem).optional() }),
  contacts: z.object({ title, items: z.array(contactItem).optional() }),
  form: z.object({ title, form_key: z.string().default('rsvp') }),
  calendar: z.object({ title }),
  text: z.object({ title, text: textValueSchema.optional() }),
  /** Pessoas: formadores, oradores, padrinhos… (por omissão de details.trainers/speakers/godparents). */
  people: z.object({ title, items: z.array(personItem).optional() }),
  /** Informações práticas: preço, vagas, materiais, o que levar… */
  info: z.object({ title, items: z.array(infoItem).optional() }),
  footer: z.object({ text: textValueSchema.optional() }),
} satisfies Record<BlockType, z.ZodType>

export type BlockProps<T extends BlockType> = z.infer<(typeof blockPropsSchemas)[T]>

const L = (pt: string, en: string) => ({ pt, en })
const titleField = {
  key: 'title',
  type: 'text',
  label: L('Título da secção', 'Section title'),
} as const

/** Campos do editor de cada bloco (formato FieldSchema, igual ao dos formulários). */
export const blockEditorFields: Record<BlockType, FieldSchema> = {
  hero: {
    version: 1,
    fields: [
      { key: 'kicker', type: 'text', label: L('Frase de abertura', 'Opening line') },
      {
        key: 'title',
        type: 'text',
        label: L('Título (por omissão: nomes)', 'Title (default: names)'),
      },
      { key: 'subtitle', type: 'text', label: L('Subtítulo', 'Subtitle') },
      { key: 'image', type: 'image', label: L('Imagem de capa', 'Cover image') },
    ],
  },
  envelope: {
    version: 1,
    fields: [
      {
        key: 'style',
        type: 'select',
        label: L('Estilo da abertura', 'Opening style'),
        options: [
          { value: 'seal', label: L('Quebrar o selo', 'Break the seal') },
          { value: 'envelope', label: L('Abrir o envelope', 'Open the envelope') },
        ],
      },
      {
        key: 'monogram',
        type: 'text',
        label: L('Monograma (1–3 letras)', 'Monogram (1–3 letters)'),
        max: 3,
      },
    ],
  },
  countdown: { version: 1, fields: [titleField] },
  story: {
    version: 1,
    fields: [titleField, { key: 'text', type: 'richtext', label: L('História', 'Story') }],
  },
  schedule: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Momentos', 'Moments'),
        fields: [
          { key: 'time', type: 'time', label: L('Hora', 'Time') },
          { key: 'title', type: 'text', label: L('Momento', 'Moment'), required: true },
          { key: 'description', type: 'text', label: L('Descrição', 'Description') },
        ],
      },
    ],
  },
  venue: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'locations',
        type: 'repeater',
        label: L('Locais', 'Venues'),
        fields: [
          {
            key: 'label',
            type: 'text',
            label: L('Etiqueta (ex.: Cerimónia)', 'Label (e.g. Ceremony)'),
          },
          { key: 'time', type: 'time', label: L('Hora', 'Time') },
          { key: 'name', type: 'text', label: L('Nome do local', 'Place name') },
          { key: 'address', type: 'text', label: L('Morada', 'Address'), required: true },
          { key: 'lat', type: 'number', label: L('Latitude', 'Latitude'), min: -90, max: 90 },
          { key: 'lng', type: 'number', label: L('Longitude', 'Longitude'), min: -180, max: 180 },
        ],
      },
    ],
  },
  dress_code: {
    version: 1,
    fields: [titleField, { key: 'text', type: 'textarea', label: L('Indicações', 'Guidance') }],
  },
  accommodation: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Alojamentos', 'Places to stay'),
        fields: [
          { key: 'name', type: 'text', label: L('Nome', 'Name'), required: true },
          { key: 'url', type: 'url', label: L('Site', 'Website') },
          { key: 'notes', type: 'textarea', label: L('Notas', 'Notes') },
        ],
      },
    ],
  },
  gifts: {
    version: 1,
    fields: [
      titleField,
      { key: 'message', type: 'textarea', label: L('Mensagem', 'Message') },
      { key: 'iban', type: 'text', label: L('IBAN', 'IBAN') },
      { key: 'mbway', type: 'phone', label: L('MB Way', 'MB Way') },
      { key: 'list_url', type: 'url', label: L('Lista de presentes (link)', 'Gift list (link)') },
    ],
  },
  gallery: {
    version: 1,
    fields: [
      titleField,
      { key: 'images', type: 'gallery', label: L('Imagens', 'Images'), max: 24 },
    ],
  },
  faq: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Perguntas', 'Questions'),
        fields: [
          { key: 'question', type: 'text', label: L('Pergunta', 'Question'), required: true },
          { key: 'answer', type: 'textarea', label: L('Resposta', 'Answer'), required: true },
        ],
      },
    ],
  },
  contacts: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Contactos', 'Contacts'),
        fields: [
          { key: 'name', type: 'text', label: L('Nome', 'Name'), required: true },
          { key: 'phone', type: 'phone', label: L('Telefone', 'Phone') },
          { key: 'email', type: 'email', label: L('Email', 'Email') },
        ],
      },
    ],
  },
  form: {
    version: 1,
    fields: [
      titleField,
      { key: 'form_key', type: 'text', label: L('Formulário', 'Form'), required: true },
    ],
  },
  calendar: { version: 1, fields: [titleField] },
  text: {
    version: 1,
    fields: [titleField, { key: 'text', type: 'richtext', label: L('Texto', 'Text') }],
  },
  people: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Pessoas', 'People'),
        fields: [
          { key: 'name', type: 'text', label: L('Nome', 'Name'), required: true },
          { key: 'role', type: 'text', label: L('Papel / cargo', 'Role') },
          { key: 'bio', type: 'textarea', label: L('Apresentação', 'Bio') },
          { key: 'photo', type: 'image', label: L('Fotografia', 'Photo') },
        ],
      },
    ],
  },
  info: {
    version: 1,
    fields: [
      titleField,
      {
        key: 'items',
        type: 'repeater',
        label: L('Informações', 'Details'),
        fields: [
          {
            key: 'label',
            type: 'text',
            label: L('Etiqueta (ex.: Preço)', 'Label (e.g. Price)'),
            required: true,
          },
          { key: 'value', type: 'text', label: L('Valor', 'Value'), required: true },
        ],
      },
    ],
  },
  footer: {
    version: 1,
    fields: [{ key: 'text', type: 'text', label: L('Assinatura', 'Sign-off') }],
  },
}
