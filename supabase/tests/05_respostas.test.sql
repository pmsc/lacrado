-- Fase 3: respostas públicas (submit_form), edição por token e preferências do anfitrião.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;

create function pg_temp.submit(slug text, attending boolean, party integer, token text default null,
  consent boolean default true, pw text default null)
returns jsonb language sql as $$
  select public.submit_form(slug, 'rsvp', jsonb_build_object('name', 'Teste'), attending, party, 'pt',
    consent, token, now() + interval '30 days', pw)
$$;

-- ── Envio (como o servidor: service role) ────────────────────────────────────
set local role service_role;

select is((pg_temp.submit('teresa-e-paulo', true, 2, 'hash-1')) ->> 'ok', 'true', 'resposta válida é aceite');
select is((select count(*)::int from public.submissions s join public.events e on e.id = s.event_id
  where e.slug = 'teresa-e-paulo' and s.attending and s.party_size = 2 and s.origin = 'guest'
    and s.consent_at is not null), 2, 'fica gravada com presença, pessoas, origem e consentimento');
select is((pg_temp.submit('teresa-e-paulo', true, 1, null, false)) ->> 'error', 'consent_required',
  'sem consentimento RGPD é recusada');
select is((pg_temp.submit('nao-existe', true, 1)) ->> 'error', 'not_found', 'convite inexistente');
select is((pg_temp.submit('workshop-ceramica', true, 1)) ->> 'error', 'not_found', 'rascunho não recebe respostas');
select is((pg_temp.submit('jantar-secreto', true, 1)) ->> 'error', 'not_found',
  'convite com password: sem password não há resposta');

-- Prazo terminado.
reset role;
update public.events set rsvp_deadline = now() - interval '1 day' where slug = 'festa-da-ana';
set local role service_role;
select is((pg_temp.submit('festa-da-ana', true, 1)) ->> 'error', 'closed', 'depois do prazo é recusada');

-- Ainda não abriu.
reset role;
update public.event_forms set opens_at = now() + interval '1 day'
where event_id = (select id from public.events where slug = 'teresa-e-paulo');
set local role service_role;
select is((pg_temp.submit('teresa-e-paulo', true, 1)) ->> 'error', 'not_open', 'antes de abrir é recusada');
reset role;
update public.event_forms set opens_at = null
where event_id = (select id from public.events where slug = 'teresa-e-paulo');

-- Vagas: 4 lugares; já há 2 (seed) + 2 (acima) = 4 ocupados por quem vai.
update public.event_forms set capacity = 4
where event_id = (select id from public.events where slug = 'teresa-e-paulo');
set local role service_role;
select is((pg_temp.submit('teresa-e-paulo', true, 1)) ->> 'error', 'full', 'sem vagas é recusada');
select is((pg_temp.submit('teresa-e-paulo', false, 0)) ->> 'ok', 'true', '"não vou" é aceite mesmo sem vagas');

-- ── Edição pelo link do convidado ────────────────────────────────────────────
select is((public.get_submission_by_token('hash-1')) ->> 'slug', 'teresa-e-paulo', 'o token encontra a resposta');
select is((public.get_submission_by_token('hash-errado')), null, 'token errado não encontra nada');
select is((public.update_submission_by_token('hash-1', '{"name":"Editado"}', true, 3)) ->> 'error', 'full',
  'editar para mais pessoas respeita as vagas (descontando a própria resposta)');
select is((public.update_submission_by_token('hash-1', '{"name":"Editado"}', true, 2)) ->> 'ok', 'true',
  'editar dentro das vagas é aceite');
select is((select data ->> 'name' from public.submissions s join public.submission_tokens t
  on t.submission_id = s.id where t.token_hash = 'hash-1'), 'Editado', 'a edição fica gravada');

reset role;
update public.submission_tokens set expires_at = now() - interval '1 minute' where token_hash = 'hash-1';
set local role service_role;
select is((public.get_submission_by_token('hash-1')), null, 'token expirado deixa de funcionar');

-- ── Ninguém além do servidor chama estas funções ─────────────────────────────
reset role;
set local role anon;
select throws_ok($$ select pg_temp.submit('teresa-e-paulo', true, 1) $$, '42501', null, 'anon não chama submit_form');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');
select throws_ok($$ select public.get_submission_by_token('x') $$, '42501', null,
  'autenticado não chama get_submission_by_token');

-- ── Preferências do anfitrião ────────────────────────────────────────────────
select is(
  public.update_event_settings('10000000-0000-4000-a000-00000000000a',
    '{"notify_each_response": true, "daily_digest": false, "role": "owner", "x": 1}'),
  '{"daily_digest": false, "notify_each_response": true}'::jsonb,
  'o host muda só as preferências permitidas');
select throws_ok(
  $$ select public.update_event_settings('10000000-0000-4000-a000-00000000000b', '{"daily_digest": true}') $$,
  '42501', null, 'o host não muda as preferências do convite de outro cliente');
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000004');
select throws_ok(
  $$ select public.update_event_settings('10000000-0000-4000-a000-00000000000a', '{"daily_digest": true}') $$,
  '42501', null, 'o viewer não muda preferências');

-- ── Soft delete pelo host ────────────────────────────────────────────────────
reset role;
select pg_temp.as_user('00000000-0000-4000-a000-000000000002');
update public.submissions set deleted_at = now()
where event_id = '10000000-0000-4000-a000-00000000000a' and data ->> 'name' = 'John Smith';
select is((select count(*)::int from public.submissions where data ->> 'name' = 'John Smith' and deleted_at is not null),
  1, 'o host apaga (soft delete) uma resposta do seu convite');

-- ── Demos com pacotes que incluem o que mostram ──────────────────────────────
reset role;
select is((select p.slug from public.events e join public.packages p on p.id = e.package_id
  where e.slug = 'demo-casamento'), 'exclusivo', 'demo de casamento no Exclusivo');
select is((select p.slug from public.events e join public.packages p on p.id = e.package_id
  where e.slug = 'demo-aniversario'), 'premium', 'demo de aniversário no Premium');

select * from finish();
rollback;
