-- Fase 4 (Studio): só o owner cria/edita tipos, temas e acessos; os clientes não.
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

-- ── Cliente A ────────────────────────────────────────────────────────────────
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');

select throws_ok(
  $$ insert into public.event_types (slug, name, field_schema, default_blocks, default_rsvp_schema)
     values ('tipo-pirata', '{"pt":"Pirata"}', '{"version":1,"fields":[]}', '[]', '{"version":1,"fields":[]}') $$,
  '42501', null, 'cliente não cria tipos de evento');
select is(pg_temp.affected($$ update public.event_types set name = '{"pt":"X"}' $$), 0,
  'cliente não altera tipos de evento');
select throws_ok(
  $$ insert into public.themes (slug, name, tokens) values ('tema-pirata', '{"pt":"Pirata"}', '{}') $$,
  '42501', null, 'cliente não cria temas');
select is(pg_temp.affected($$ update public.themes set name = '{"pt":"X"}' $$), 0, 'cliente não altera temas');
select is(pg_temp.affected($$ delete from public.event_members where event_id = '10000000-0000-4000-a000-00000000000a' $$), 0,
  'cliente não tira acessos ao seu próprio convite');
select is(pg_temp.affected($$ update public.events set status = 'archived' where slug = 'teresa-e-paulo' $$), 0,
  'cliente não muda o estado do convite');

-- ── Owner ────────────────────────────────────────────────────────────────────
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000001');

select lives_ok(
  $$ insert into public.themes (slug, name, tokens, is_custom)
     values ('tema-a-medida', '{"pt":"À medida"}',
       (select tokens from public.themes where slug = 'lacrado-classico'), true) $$,
  'owner cria um tema personalizado');
select lives_ok(
  $$ insert into public.event_types (slug, name, field_schema, default_blocks, default_rsvp_schema)
     values ('jantar-de-curso', '{"pt":"Jantar de curso"}', '{"version":1,"fields":[]}', '[]',
       '{"version":1,"fields":[{"key":"name","type":"text","label":{"pt":"Nome"},"required":true}]}') $$,
  'owner cria um tipo de evento');
select lives_ok(
  $$ insert into public.event_members (event_id, user_id, role)
     values ('10000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-000000000002', 'viewer')
     on conflict (event_id, user_id) do update set role = excluded.role $$,
  'owner dá acesso a um cliente');

-- Temas personalizados não aparecem no catálogo público.
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is_empty($$ select 1 from public.themes where slug = 'tema-a-medida' $$,
  'tema personalizado não é público');

select * from finish();
rollback;
