/**
 * Promove um utilizador existente a owner (dono da plataforma).
 *
 *   pnpm owner:promote <email>
 *
 * Usa NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (de .env.local ou do
 * ambiente). O utilizador tem de existir no Supabase Auth (Authentication → Users →
 * "Add user" / "Invite"); o sign-up público está desligado.
 */
import { createClient } from '@supabase/supabase-js'

const email = process.argv[2]?.trim().toLowerCase()
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()

if (!email || !email.includes('@')) {
  console.error('Uso: pnpm owner:promote <email>')
  process.exit(1)
}
if (!url || !key) {
  console.error(
    'Faltam NEXT_PUBLIC_SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY (ver .env.example).',
  )
  process.exit(1)
}

const supabase = createClient(new URL(url).origin, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const { data, error } = await supabase
  .from('profiles')
  .update({ role: 'owner' })
  .eq('email', email) // o Supabase Auth guarda os emails em minúsculas
  .select('id, email, role')

if (error) {
  console.error(`Erro: ${error.message}`)
  process.exit(1)
}
if (!data?.length) {
  console.error(
    `Não existe nenhum utilizador com o email ${email}. Crie-o primeiro no Supabase (Authentication → Users).`,
  )
  process.exit(1)
}
console.log(`✓ ${data[0]!.email} é agora owner.`)
