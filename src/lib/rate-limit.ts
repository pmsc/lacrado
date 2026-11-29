/**
 * Limitador simples em memória (janela fixa), por instância do servidor.
 * Chega para travar abusos óbvios (ex.: adivinhar a password de um convite); a
 * proteção anti-spam completa dos formulários chega na Fase 3.
 */
const buckets = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k)
    }
    return { ok: true, remaining: limit - 1 }
  }
  bucket.count += 1
  return { ok: bucket.count <= limit, remaining: Math.max(0, limit - bucket.count) }
}
