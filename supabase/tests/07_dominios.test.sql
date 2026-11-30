-- Fase 6: resolução pública de domínios personalizados e permissões.
begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- Dados (como postgres): A = teresa-e-paulo (publicado), B = festa-da-ana.
insert into public.event_domains (event_id, domain, is_primary, redirect_to_primary, status) values
  ('10000000-0000-4000-a000-00000000000a', 'teresa-paulo.example', true, false, 'active'),
  ('10000000-0000-4000-a000-00000000000a', 'www.teresa-paulo.example', false, true, 'active'),
  ('10000000-0000-4000-a000-00000000000a', 'pendente.example', true, false, 'verifying'),
  ('10000000-0000-4000-a000-00000000000a', 'outro-ativo.example', true, false, 'active'),
  ('10000000-0000-4000-a000-00000000000b', 'removido.example', true, false, 'removed');
insert into public.domain_registrations (domain, registrar, renews_at)
  values ('teresa-paulo.example', 'PTisp', current_date + 20);

-- ── Anónimo ─────────────────────────────────────────────────────────────────
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

select is(public.resolve_custom_domain('teresa-paulo.example'),
  '{"slug": "teresa-e-paulo", "redirect_to": null}'::jsonb, 'domínio ativo resolve para o convite');
select is(public.resolve_custom_domain('Teresa-Paulo.example'),
  '{"slug": "teresa-e-paulo", "redirect_to": null}'::jsonb, 'sem distinção de maiúsculas');
select is(public.resolve_custom_domain('www.teresa-paulo.example'),
  '{"slug": "teresa-e-paulo", "redirect_to": "teresa-paulo.example"}'::jsonb, 'www redireciona para o principal');
select is(public.resolve_custom_domain('pendente.example'), null, 'domínio por verificar não resolve');
select is(public.resolve_custom_domain('removido.example'), null, 'domínio removido não resolve');
select is(public.resolve_custom_domain('nao-existe.example'), null, 'domínio desconhecido não resolve');
select throws_ok($$ select * from public.event_domains $$, '42501', null, 'anon não lê event_domains');

-- Convite em rascunho deixa de resolver.
reset role;
update public.events set status = 'draft' where id = '10000000-0000-4000-a000-00000000000a';
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select is(public.resolve_custom_domain('teresa-paulo.example'), null, 'convite em rascunho não resolve');
reset role;
update public.events set status = 'published' where id = '10000000-0000-4000-a000-00000000000a';

-- ── Cliente A (anfitrião do convite A) ─────────────────────────────────────
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-4000-a000-000000000002', 'role', 'authenticated')::text, true);
set local role authenticated;

select ok((select count(*) from public.event_domains where event_id = '10000000-0000-4000-a000-00000000000a') = 5,
  'anfitrião vê os domínios do seu convite (4 + 1 do seed)');
select is_empty($$ select 1 from public.event_domains where event_id = '10000000-0000-4000-a000-00000000000b' $$,
  'anfitrião não vê domínios de outros convites');
select is_empty($$ select 1 from public.domain_registrations $$, 'anfitrião não vê os dados de compra');
select throws_ok(
  $$ insert into public.event_domains (event_id, domain) values ('10000000-0000-4000-a000-00000000000a', 'meu.example') $$,
  '42501', null, 'anfitrião não adiciona domínios');

select * from finish();
rollback;
