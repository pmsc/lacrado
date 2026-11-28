-- ─────────────────────────────────────────────────────────────────────────────
-- Cria perfis (papel client) para utilizadores do Auth que já existiam antes de o
-- trigger on_auth_user_created existir — por exemplo, contas criadas no painel do
-- Supabase antes do primeiro deploy destas migrations. Idempotente.
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.profiles (id, email, full_name)
select u.id, coalesce(u.email, ''), nullif(u.raw_user_meta_data ->> 'full_name', '')
from auth.users u
on conflict (id) do nothing;
