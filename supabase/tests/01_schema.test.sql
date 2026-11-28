-- Estrutura de segurança: RLS ligado em tudo e o papel anon sem acesso a dados privados.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

select is_empty(
  $$ select c.relname::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'todas as tabelas do schema public têm RLS ativo'
);

-- anon (chave pública no browser) não tem qualquer privilégio sobre dados privados.
select is(has_table_privilege('anon', 'public.' || t, 'select'), false, 'anon não lê ' || t)
from unnest(array[
  'profiles', 'events', 'event_members', 'event_forms', 'event_internal', 'event_revisions',
  'submissions', 'submission_tokens', 'event_domains', 'domain_registrations', 'leads', 'page_views'
]) as t;

select is(has_table_privilege('anon', 'public.' || t, 'insert'), false, 'anon não escreve em ' || t)
from unnest(array[
  'profiles', 'events', 'submissions', 'leads', 'page_views', 'packages', 'event_types', 'themes'
]) as t;

-- O catálogo é público (só leitura).
select is(has_table_privilege('anon', 'public.' || t, 'select'), true, 'anon lê o catálogo ' || t)
from unnest(array['packages', 'event_types', 'themes']) as t;

-- A API pública dos convites só corre no servidor (service role).
select is(has_function_privilege('anon', 'public.get_public_event(text,text)', 'execute'), false,
  'anon não executa get_public_event');
select is(has_function_privilege('authenticated', 'public.get_public_event(text,text)', 'execute'), false,
  'authenticated não executa get_public_event');
select is(has_function_privilege('anon', 'public.track_view(text)', 'execute'), false,
  'anon não executa track_view');
select is(has_function_privilege('service_role', 'public.get_public_event(text,text)', 'execute'), true,
  'service_role executa get_public_event');

-- Ninguém autenticado altera a coluna role.
select is(has_column_privilege('authenticated', 'public.profiles', 'role', 'update'), false,
  'authenticated não pode atualizar profiles.role');

-- Todos os utilizadores do Auth têm perfil (trigger + backfill da migration).
select is_empty(
  $$ select u.id from auth.users u left join public.profiles p on p.id = u.id where p.id is null $$,
  'todos os utilizadores do Auth têm perfil'
);

-- Slugs.
select ok(public.is_valid_slug('teresa-e-paulo'), 'slug válido');
select ok(not public.is_valid_slug('studio'), 'slug reservado é inválido');
select ok(not public.is_valid_slug('Maiusculas'), 'slug com maiúsculas é inválido');
select throws_ok(
  $$ insert into public.events (slug, title, event_type_id)
     values ('www', 'x', (select id from public.event_types limit 1)) $$,
  '23514', null, 'não se cria um convite com slug reservado'
);

select * from finish();
rollback;
