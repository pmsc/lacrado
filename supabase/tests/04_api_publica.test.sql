-- API pública dos convites (chamada pelo servidor com a service role).
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

set local role service_role;

select is(public.get_public_event('teresa-e-paulo') ->> 'slug', 'teresa-e-paulo', 'devolve um convite publicado');
select is((public.get_public_event('teresa-e-paulo') ->> 'locked')::boolean, false, 'convite sem password não está bloqueado');
select is(jsonb_array_length(public.get_public_event('teresa-e-paulo') -> 'forms'), 1, 'inclui os formulários ativos');
select is(public.get_public_event('teresa-e-paulo') -> 'theme' ->> 'slug', 'casamento-romantico', 'inclui o tema');
select is((public.get_public_event('teresa-e-paulo') -> 'features' ->> 'countdown')::boolean, true,
  'inclui as features do pacote (Premium → countdown)');
select ok(not (public.get_public_event('teresa-e-paulo') ? 'title'), 'não expõe o título interno');
select ok(public.get_public_event('teresa-e-paulo')::text not like '%WhatsApp%', 'não expõe notas internas');
select ok(public.get_public_event('teresa-e-paulo')::text not like '%page_password_hash%', 'não expõe hashes');

select is(public.get_public_event('workshop-ceramica'), null, 'rascunhos não são públicos');
select is(public.get_public_event('nao-existe'), null, 'slug inexistente devolve null');

select is((public.get_public_event('jantar-secreto') ->> 'locked')::boolean, true, 'convite com password fica bloqueado');
select ok(not (public.get_public_event('jantar-secreto') ? 'details'), 'bloqueado não devolve conteúdo');
select is((public.get_public_event('jantar-secreto', 'errada') ->> 'locked')::boolean, true, 'password errada não desbloqueia');
select is((public.get_public_event('jantar-secreto', 'segredo') ->> 'locked')::boolean, false, 'password certa desbloqueia');
select is((public.get_public_event('jantar-secreto', 'segredo') ->> 'has_password')::boolean, true, 'indica que tem password');

-- Convite fechado continua visível (RSVP fechado / evento terminado); arquivado deixa de estar.
reset role;
update public.events set status = 'closed' where slug = 'festa-da-ana';
set local role service_role;
select isnt(public.get_public_event('festa-da-ana'), null, 'convite fechado continua público');
reset role;
update public.events set status = 'archived' where slug = 'festa-da-ana';
set local role service_role;
select is(public.get_public_event('festa-da-ana'), null, 'convite arquivado deixa de ser público');

-- Visitas agregadas por dia.
reset role;
delete from public.page_views;
set local role service_role;
select public.track_view('teresa-e-paulo');
select public.track_view('teresa-e-paulo');
select public.track_view('workshop-ceramica');
reset role;
select is((select sum(views)::int from public.page_views), 2, 'conta visitas de convites publicados (e não de rascunhos)');

-- Datas de retenção derivadas do pacote (Essencial = 3 meses após o evento).
select is(
  (select data_retention_until from public.events where slug = 'festa-da-ana'),
  (select coalesce(ends_at, starts_at) + interval '3 months' from public.events where slug = 'festa-da-ana'),
  'retenção dos dados = data do evento + meses online do pacote'
);

select * from finish();
rollback;
