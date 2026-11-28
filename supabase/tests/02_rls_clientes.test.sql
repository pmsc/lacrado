-- Isolamento entre clientes: o cliente A não lê nem altera nada do convite B (e vice-versa).
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- Helpers locais a esta transação.
create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
create function pg_temp.affected(sql text) returns integer language plpgsql as $$
declare n integer;
begin
  execute sql;
  get diagnostics n = row_count;
  return n;
end $$;

-- IDs do seed.
--   cliente A = ...0002 (host de A), cliente B = ...0003 (host de B)
--   evento A  = 10000000-...000a, evento B = 10000000-...000b

-- ── Cliente A ────────────────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');

select results_eq($$ select slug from public.events order by slug $$,
  array['teresa-e-paulo'], 'cliente A vê apenas o seu convite');
select is((select count(*)::int from public.submissions), 2, 'cliente A vê apenas as respostas do seu convite');
select is_empty($$ select 1 from public.submissions where event_id = '10000000-0000-4000-a000-00000000000b' $$,
  'cliente A não vê respostas do convite B');
select is_empty($$ select 1 from public.event_forms where event_id = '10000000-0000-4000-a000-00000000000b' $$,
  'cliente A não vê formulários do convite B');
select is((select count(*)::int from public.event_members), 2, 'cliente A vê só os membros do seu convite');
select is_empty($$ select 1 from public.page_views where event_id = '10000000-0000-4000-a000-00000000000b' $$,
  'cliente A não vê visitas do convite B');
select is((select count(*)::int from public.event_domains), 1, 'cliente A vê o domínio do seu convite');
select is_empty($$ select 1 from public.event_internal $$, 'cliente A não vê dados internos (nem os do seu convite)');
select is_empty($$ select 1 from public.event_revisions $$, 'cliente A não vê rondas de revisão');
select is_empty($$ select 1 from public.domain_registrations $$, 'cliente A não vê custos de domínios');
select is_empty($$ select 1 from public.leads $$, 'cliente A não vê leads');
select results_eq($$ select email from public.profiles $$, array['cliente-a@lacrado.test'],
  'cliente A vê apenas o próprio perfil');

-- Escritas no convite B: nada passa.
select is(pg_temp.affected($$ update public.events set title = 'x' where id = '10000000-0000-4000-a000-00000000000b' $$),
  0, 'cliente A não altera o convite B');
select is(pg_temp.affected($$ update public.submissions set data = '{}' where event_id = '10000000-0000-4000-a000-00000000000b' $$),
  0, 'cliente A não altera respostas do convite B');
select is(pg_temp.affected($$ update public.submissions set deleted_at = now() where event_id = '10000000-0000-4000-a000-00000000000b' $$),
  0, 'cliente A não apaga (soft) respostas do convite B');
select is(pg_temp.affected($$ delete from public.submissions where event_id = '10000000-0000-4000-a000-00000000000b' $$),
  0, 'cliente A não apaga respostas do convite B');
select throws_ok(
  $$ insert into public.submissions (event_id, form_id, data, origin)
     values ('10000000-0000-4000-a000-00000000000b', '20000000-0000-4000-a000-00000000000b', '{}', 'admin') $$,
  '42501', null, 'cliente A não insere respostas no convite B');
select throws_ok(
  $$ insert into public.event_members (event_id, user_id, role)
     values ('10000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-000000000002', 'host') $$,
  '42501', null, 'cliente A não se junta ao convite B');
select throws_ok(
  $$ update public.submissions set event_id = '10000000-0000-4000-a000-00000000000b',
       form_id = '20000000-0000-4000-a000-00000000000b'
     where event_id = '10000000-0000-4000-a000-00000000000a' $$,
  '42501', null, 'cliente A não move respostas do seu convite para o convite B');

-- No próprio convite: o host gere respostas (soft delete), mas não edita o convite.
select is(pg_temp.affected($$ update public.events set title = 'x' where id = '10000000-0000-4000-a000-00000000000a' $$),
  0, 'cliente A não edita o próprio convite (só o owner)');
select lives_ok(
  $$ insert into public.submissions (event_id, form_id, data, origin)
     values ('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-00000000000a', '{"name":"Manual"}', 'admin') $$,
  'host adiciona uma resposta manual ao seu convite');
select throws_ok(
  $$ insert into public.submissions (event_id, form_id, data, origin)
     values ('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-00000000000a', '{}', 'guest') $$,
  '42501', null, 'host não insere respostas como se fosse um convidado');
select is(pg_temp.affected($$ update public.submissions set deleted_at = now()
     where event_id = '10000000-0000-4000-a000-00000000000a' and data->>'name' = 'Maria Oliveira' $$),
  1, 'host faz soft delete de uma resposta do seu convite');
select is(pg_temp.affected($$ delete from public.submissions where event_id = '10000000-0000-4000-a000-00000000000a' $$),
  0, 'host não apaga respostas de vez');

-- Perfis e papéis.
select throws_ok(
  $$ update public.profiles set role = 'owner' where id = '00000000-0000-4000-a000-000000000002' $$,
  '42501', null, 'cliente não se promove a owner');
select is(pg_temp.affected($$ update public.profiles set full_name = 'Teresa S.' where id = '00000000-0000-4000-a000-000000000002' $$),
  1, 'cliente edita o próprio nome');
select is(pg_temp.affected($$ update public.profiles set full_name = 'x' where id = '00000000-0000-4000-a000-000000000003' $$),
  0, 'cliente não edita o perfil de outro');
select throws_ok($$ select public.set_event_password('10000000-0000-4000-a000-00000000000a', 'x') $$,
  '42501', null, 'cliente não define a password do convite');

-- Catálogo: lê, não escreve.
select ok((select count(*) from public.packages) = 3, 'cliente lê os pacotes');
select throws_ok(
  $$ insert into public.packages (slug, name, online_months) values ('hack', '{}', 1) $$,
  '42501', null, 'cliente não cria pacotes');

-- Storage: clientes não carregam ficheiros.
select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner) values ('event-media', 'x/hack.png', auth.uid()) $$,
  '42501', null, 'cliente não carrega ficheiros para o storage');

-- ── Cliente B ────────────────────────────────────────────────────────────────
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000003');

select results_eq($$ select slug from public.events order by slug $$,
  array['festa-da-ana'], 'cliente B vê apenas o seu convite');
select is_empty($$ select 1 from public.submissions where event_id = '10000000-0000-4000-a000-00000000000a' $$,
  'cliente B não vê respostas do convite A');
select is_empty($$ select 1 from public.event_domains $$, 'cliente B não vê o domínio do convite A');
select is(pg_temp.affected($$ update public.submissions set data = '{}' where event_id = '10000000-0000-4000-a000-00000000000a' $$),
  0, 'cliente B não altera respostas do convite A');

select * from finish();
rollback;
