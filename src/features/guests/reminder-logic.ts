/** Regras dos lembretes (puras, testadas). */

export const DEFAULT_REMINDER_DAYS = 3
const DAY = 86_400_000

/** Prazo efetivo das respostas: o do formulário principal, senão o do convite. */
export function responseDeadline(
  formClosesAt: string | null | undefined,
  eventDeadline: string | null,
) {
  return formClosesAt ?? eventDeadline ?? null
}

/** Estamos nos `days` dias antes do prazo (e o prazo ainda não passou)? */
export function inReminderWindow(deadline: string | null, days: number, now = Date.now()) {
  if (!deadline) return false
  const end = Date.parse(deadline)
  return now < end && now >= end - days * DAY
}

/**
 * Convidados a lembrar: sem resposta e com email. No envio automático só quem nunca
 * recebeu lembrete; no envio manual também quem recebeu há mais de 24 h.
 */
export function guestsToRemind<
  T extends { email: string | null; status: string; remindedAt: string | null },
>(guests: T[], mode: 'auto' | 'manual', now = Date.now()) {
  return guests.filter(
    (g) =>
      g.email &&
      g.status === 'pending' &&
      (g.remindedAt === null || (mode === 'manual' && now - Date.parse(g.remindedAt) > DAY)),
  )
}
