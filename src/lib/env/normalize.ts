/**
 * Normaliza o URL do projeto Supabase para a origem (`https://<ref>.supabase.co`).
 * O painel do Supabase mostra às vezes o "API URL" com caminho (ex.: `/rest/v1/`), e
 * os clientes do Supabase precisam do URL base: o caminho é descartado.
 */
export function normalizeSupabaseUrl(value: string): string {
  return new URL(value.trim()).origin
}
