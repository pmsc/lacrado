-- Fase 7: convidados com link pessoal, respostas ligadas ao convidado, galeria e purge RGPD.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- E = rsvp-teste (publicado, Premium). Anfitrião: …005; leitor: …006. Cliente A: …002.
insert into public.guests (id, event_id, name, email, max_party, token) values
  ('30000000-0000-4000-a000-000000000001', '10000000-0000-4000-a000-00000000000e', 'Ana Convidada', 'ana@example.com', 2, 'token-ana'),
  ('30000000-0000-4000-a000-000000000002', '10000000-0000-4000-a000-00000000000e', 'Rui Convidado', null, 1, 'token-rui');

select throws_ok($$ insert into public.guests (event_id, name, email)
  values ('10000000-0000-4000-a000-00000000000e', 'X', 'Maiusculas@Example.com') $$,
  '23514', null, 'email guardado em minúsculas');

-- ── Service role (o servidor da app) ────────────────────────────────────────
set local role service_role;

select is(public.guest_open('rsvp-teste', 'token-ana') ->> 'name', 'Ana Convidada', 'link pessoal devolve o nome');
select is((select open_count from public.guests where token = 'token-ana'), 1, 'abertura registada');
select isnt((select opened_at from public.guests where token = 'token-ana'), null, 'opened_at preenchido');
select public.guest_open('rsvp-teste', 'token-ana', false);
select is((select open_count from public.guests where token = 'token-ana'), 1, 'sem p_track não conta');
select is(public.guest_open('rsvp-teste', 'nao-existe'), null, 'token desconhecido');
select is(public.guest_open('teresa-e-paulo', 'token-ana'), null, 'token de outro convite');

select is(public.submit_form('rsvp-teste', 'rsvp', '{"name":"Ana"}', true, 3, 'pt', true, null, null, null, 'token-ana') ->> 'error',
  'too_many', 'mais pessoas do que o máximo do convidado');
select is(public.submit_form('rsvp-teste', 'rsvp', '{"name":"Ana"}', true, 2, 'pt', true, null, null, null, 'token-ana') ->> 'ok',
  'true', 'resposta com link pessoal');
select is((select guest_id from public.submissions where data ->> 'name' = 'Ana' and event_id = '10000000-0000-4000-a000-00000000000e'),
  '30000000-0000-4000-a000-000000000001'::uuid, 'resposta ligada ao convidado');
select is(public.submit_form('rsvp-teste', 'rsvp', '{"name":"Ana"}', true, 1, 'pt', true, null, null, null, 'token-ana') ->> 'error',
  'already_answered', 'segunda resposta do mesmo convidado recusada');
select is((public.guest_open('rsvp-teste', 'token-ana', false) ->> 'responded')::boolean, true, 'convidado marcado como respondido');
select is(public.submit_form('rsvp-teste', 'rsvp', '{"name":"Sem link"}', false, 0, 'pt', true, null, null, null, 'token-falso') ->> 'ok',
  'true', 'token desconhecido: resposta genérica');
reset role;

-- ── Anónimo ─────────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select throws_ok($$ select * from public.guests $$, '42501', null, 'anon não lê convidados');
select throws_ok($$ select public.guest_open('rsvp-teste', 'token-ana') $$, '42501', null, 'anon não chama guest_open');
reset role;

-- ── Anfitrião, leitor e outro cliente ───────────────────────────────────────
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-4000-a000-000000000005', 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select count(*)::int from public.guests), 2, 'anfitrião vê os convidados do seu convite');
select lives_ok($$ insert into public.guests (event_id, name) values ('10000000-0000-4000-a000-00000000000e', 'Novo') $$,
  'anfitrião adiciona convidados');
select lives_ok($$ insert into public.guest_groups (event_id, name) values ('10000000-0000-4000-a000-00000000000e', 'Família') $$,
  'anfitrião cria grupos');
select lives_ok($$ insert into public.event_photos (event_id, path) values
  ('10000000-0000-4000-a000-00000000000e', 'events/10000000-0000-4000-a000-00000000000e/galeria/a.jpg') $$,
  'anfitrião junta fotos à galeria');
select throws_ok($$ insert into public.event_photos (event_id, path) values
  ('10000000-0000-4000-a000-00000000000e', 'outro/sitio.jpg') $$, '23514', null, 'fotos só na pasta da galeria do convite');
reset role;

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-4000-a000-000000000006', 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select count(*)::int from public.guests), 3, 'leitor vê os convidados');
select throws_ok($$ insert into public.guests (event_id, name) values ('10000000-0000-4000-a000-00000000000e', 'Leitor') $$,
  '42501', null, 'leitor não adiciona convidados');
reset role;

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-4000-a000-000000000002', 'role', 'authenticated')::text, true);
set local role authenticated;
select is_empty($$ select 1 from public.guests where event_id = '10000000-0000-4000-a000-00000000000e' $$,
  'cliente de outro convite não vê estes convidados');
select is_empty($$ select 1 from public.event_photos $$, 'nem a galeria');
reset role;

-- ── RGPD: anonimização depois do prazo de retenção ──────────────────────────
set local role service_role;
select is(public.purge_event_data('10000000-0000-4000-a000-00000000000e') ->> 'error', 'not_expired',
  'convite ainda dentro do prazo não é anonimizado');
reset role;
update public.events set data_retention_until = now() - interval '1 day' where id = '10000000-0000-4000-a000-00000000000e';
set local role service_role;
select is(public.purge_event_data('10000000-0000-4000-a000-00000000000e') ->> 'ok', 'true', 'anonimização corre');
select is_empty($$ select 1 from public.guests where event_id = '10000000-0000-4000-a000-00000000000e' $$, 'convidados apagados');
select is_empty($$ select 1 from public.event_photos where event_id = '10000000-0000-4000-a000-00000000000e' $$, 'fotos apagadas');
select is_empty($$ select 1 from public.submissions where event_id = '10000000-0000-4000-a000-00000000000e' and data <> '{}' $$,
  'respostas sem dados pessoais');
select ok((select count(*) from public.submissions where event_id = '10000000-0000-4000-a000-00000000000e' and attending) > 0,
  'números agregados mantêm-se');
select isnt((select data_purged_at from public.events where id = '10000000-0000-4000-a000-00000000000e'), null,
  'data da anonimização registada');

select * from finish();
rollback;
