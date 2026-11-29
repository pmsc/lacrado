import { z } from 'zod'

/** Pedido de proposta do site (formulário em /contacto). */
export const leadSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ()-]{6,20}$/)
    .optional(),
  eventType: z
    .string()
    .regex(/^[a-z0-9-]{2,40}$/)
    .optional(),
  eventDate: z.iso.date().optional(),
  package: z.enum(['essencial', 'premium', 'exclusivo']).optional(),
  message: z.string().trim().min(5).max(3000),
  locale: z.enum(['pt', 'en']),
})
