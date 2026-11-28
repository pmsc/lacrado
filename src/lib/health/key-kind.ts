/** Que tipo de chave está em NEXT_PUBLIC_SUPABASE_ANON_KEY (nunca o valor). */
export type PublicKeyKind =
  | 'publishable'
  | 'legacy-anon'
  | 'secret' // errado: chave secreta numa variável pública
  | 'legacy-service-role' // errado: chave service_role numa variável pública
  | 'unknown'

export function classifyPublicKey(key: string): PublicKeyKind {
  if (key.startsWith('sb_publishable_')) return 'publishable'
  if (key.startsWith('sb_secret_')) return 'secret'
  const [, payload] = key.split('.')
  if (key.startsWith('eyJ') && payload) {
    try {
      const role = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))?.role
      if (role === 'anon') return 'legacy-anon'
      if (role === 'service_role') return 'legacy-service-role'
    } catch {
      // não é um JWT válido
    }
  }
  return 'unknown'
}
