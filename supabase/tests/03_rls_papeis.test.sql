-- Papéis: viewer só lê, owner vê e gere tudo, anon não lê dados privados.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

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

-- ── Viewer do convite A (só leitura) ─────────────────────────────────────────
select pg_temp.as_user('00000000-0000-4000-a000-000000000004');

select results_eq($$ select slug from public.events $$, array['teresa-e-paulo'], 'viewer vê o convite onde é membro');
select is((select count(*)::int from public.submissions), 2, 'viewer lê as respostas do convite');
select is(pg_temp.affected($$ update public.submissions set data = '{}' $$), 0, 'viewer não edita respostas');
select is(pg_temp.affected($$ update public.submissions set deleted_at = now() $$), 0, 'viewer não apaga respostas');
select throws_ok(
  $$ insert into public.submissions (event_id, form_id, data, origin)
     values ('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-00000000000a', '{}', 'admin') $$,
  '42501', null, 'viewer não adiciona respostas');

-- ── Utilizador autenticado sem convites ──────────────────────────────────────
reset role;
insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-a000-0000000000ff', 'authenticated',
  'authenticated', 'novo@lacrado.test', '{}', '{}', now(), now());
select is((select role::text from public.profiles where id = '00000000-0000-4000-a000-0000000000ff'), 'client',
  'um utilizador novo recebe automaticamente o papel client');
select pg_temp.as_user('00000000-0000-4000-a000-0000000000ff');
select is_empty($$ select 1 from public.events $$, 'utilizador sem convites não vê nenhum convite');
select is_empty($$ select 1 from public.submissions $$, 'utilizador sem convites não vê respostas');

-- ── Owner ────────────────────────────────────────────────────────────────────
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');

-- (os demo-* vêm da migration de demonstração; rsvp-* são do seed do e2e)
select is((select count(*)::int from public.events where slug not like 'demo-%' and slug not like 'rsvp-%'), 4,
  'owner vê todos os convites (incluindo rascunhos)');
select is((select count(*)::int from public.submissions), 4, 'owner vê todas as respostas (3 + 1 do convite rsvp-teste)');
select is((select count(*)::int from public.event_internal), 2, 'owner vê os dados internos');
select is((select count(*)::int from public.domain_registrations), 1, 'owner vê os custos de domínios');
select is((select count(*)::int from public.leads), 1, 'owner vê os leads');
select is((select count(*)::int from public.profiles), 7, 'owner vê todos os perfis (6 do seed + 1 criado neste teste)');
select is(pg_temp.affected($$ update public.events set title = 'Novo título' where slug = 'festa-da-ana' $$),
  1, 'owner edita qualquer convite');
select lives_ok(
  $$ insert into public.event_members (event_id, user_id, role)
     values ('10000000-0000-4000-a000-00000000000c', '00000000-0000-4000-a000-000000000003', 'host') $$,
  'owner associa um cliente a um convite');
select lives_ok($$ select public.set_event_password('10000000-0000-4000-a000-00000000000b', 'nova') $$,
  'owner define a password de um convite');
select throws_ok(
  $$ update public.profiles set role = 'client' where id = '00000000-0000-4000-a000-000000000001' $$,
  '42501', null, 'nem o owner muda papéis pela API (só a service role)');

-- O cliente B passa a ver o convite C a que foi associado.
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000003');
select results_eq($$ select slug from public.events order by slug $$,
  array['festa-da-ana', 'workshop-ceramica'], 'cliente B vê o convite a que o owner o associou');

-- ── Anon (chave pública) ─────────────────────────────────────────────────────
reset role;
set local role anon;
select throws_ok($$ select 1 from public.events $$, '42501', null, 'anon não lê convites');
select throws_ok($$ select 1 from public.submissions $$, '42501', null, 'anon não lê respostas');
select throws_ok($$ select 1 from public.profiles $$, '42501', null, 'anon não lê perfis');
select throws_ok(
  $$ insert into public.leads (name, email) values ('x', 'x@example.com') $$,
  '42501', null, 'anon não insere leads diretamente (só pela Server Action)');
select throws_ok($$ select public.get_public_event('teresa-e-paulo') $$, '42501', null,
  'anon não chama a API dos convites');
select is((select count(*)::int from public.packages), 3, 'anon lê os pacotes ativos');
select is((select count(*)::int from public.event_types), 8, 'anon lê os tipos de evento ativos');

select * from finish();
rollback;
