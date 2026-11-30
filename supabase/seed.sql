-- ─────────────────────────────────────────────────────────────────────────────
-- Dados de TESTE — só para desenvolvimento local e CI (`supabase db reset`).
-- NUNCA corre em produção (o `supabase db push` não aplica o seed).
-- O catálogo (tipos, temas, pacotes) vem da migration *_seed_catalog.sql.
--
-- Utilizadores (password de todos: lacrado-dev-123):
--   owner@lacrado.test      owner (dono da plataforma)
--   cliente-a@lacrado.test  host do convite A (teresa-e-paulo)
--   cliente-b@lacrado.test  host do convite B (festa-da-ana)
--   viewer-a@lacrado.test   viewer do convite A (só lê)
--   anfitriao-e2e@lacrado.test / leitor-e2e@lacrado.test  host / viewer de rsvp-teste
--     (convite só para o e2e de RSVP + admin; ninguém mais faz login com estas contas)
--     anfitriao-e2e é também host de rsvp-exclusivo (Exclusivo: convidados, galeria — Fase 7)
-- ─────────────────────────────────────────────────────────────────────────────

-- Utilizadores do Auth (o trigger handle_new_user cria os perfis).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt('lacrado-dev-123', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name),
  now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-a000-000000000001'::uuid, 'owner@lacrado.test', 'Dono Lacrado'),
  ('00000000-0000-4000-a000-000000000002'::uuid, 'cliente-a@lacrado.test', 'Teresa Silva'),
  ('00000000-0000-4000-a000-000000000003'::uuid, 'cliente-b@lacrado.test', 'Ana Costa'),
  ('00000000-0000-4000-a000-000000000004'::uuid, 'viewer-a@lacrado.test', 'Paulo Santos'),
  ('00000000-0000-4000-a000-000000000005'::uuid, 'anfitriao-e2e@lacrado.test', 'Anfitrião E2E'),
  ('00000000-0000-4000-a000-000000000006'::uuid, 'leitor-e2e@lacrado.test', 'Leitor E2E')
) as u (id, email, full_name);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now(), now()
from auth.users
where email like '%@lacrado.test';

update public.profiles set role = 'owner' where email = 'owner@lacrado.test';

-- Convites de teste.
insert into public.events (id, slug, title, event_type_id, theme_id, status, package_id, locales, default_locale,
  starts_at, rsvp_deadline, details, blocks)
values
  ('10000000-0000-4000-a000-00000000000a', 'teresa-e-paulo', 'Casamento Teresa & Paulo',
    (select id from public.event_types where slug = 'casamento'),
    (select id from public.themes where slug = 'casamento-romantico'),
    'published', (select id from public.packages where slug = 'premium'), array['pt', 'en'], 'pt',
    '2027-06-12 16:00+01', '2027-05-15 23:59+01',
    '{"partner_1_name":"Teresa","partner_2_name":"Paulo"}',
    '[{"id":"b-hero","type":"hero","visible":true,"props":{}},{"id":"b-rsvp","type":"form","visible":true,"props":{"form_key":"rsvp"}}]'),
  ('10000000-0000-4000-a000-00000000000b', 'festa-da-ana', 'Aniversário da Ana',
    (select id from public.event_types where slug = 'aniversario'),
    (select id from public.themes where slug = 'aniversario-festivo'),
    'published', (select id from public.packages where slug = 'essencial'), array['pt'], 'pt',
    '2027-03-20 20:00+00', '2027-03-10 23:59+00',
    '{"celebrant_name":"Ana","age":30}',
    '[{"id":"b-hero","type":"hero","visible":true,"props":{}}]'),
  ('10000000-0000-4000-a000-00000000000c', 'workshop-ceramica', 'Workshop de cerâmica (rascunho)',
    (select id from public.event_types where slug = 'workshop'),
    null, 'draft', null, array['pt'], 'pt', null, null, '{"title":"Cerâmica para principiantes"}', '[]'),
  ('10000000-0000-4000-a000-00000000000d', 'jantar-secreto', 'Jantar com password',
    (select id from public.event_types where slug = 'personalizado'),
    (select id from public.themes where slug = 'lacrado-classico'),
    'published', (select id from public.packages where slug = 'exclusivo'), array['pt'], 'pt',
    '2027-01-10 20:00+00', null, '{"title":"Jantar secreto"}',
    '[{"id":"capa","type":"hero","visible":true,"props":{"kicker":"Só para convidados"}}]'),
  ('10000000-0000-4000-a000-00000000000e', 'rsvp-teste', 'Casamento de teste (e2e)',
    (select id from public.event_types where slug = 'casamento'),
    (select id from public.themes where slug = 'casamento-minimal'),
    'published', (select id from public.packages where slug = 'premium'), array['pt'], 'pt',
    '2027-10-02 16:00+01', '2027-09-01 23:59+01',
    '{"partner_1_name":"Ana","partner_2_name":"Rui"}',
    '[{"id":"capa","type":"hero","visible":true,"props":{}},{"id":"rsvp","type":"form","visible":true,"props":{"form_key":"rsvp"}}]'),
  ('10000000-0000-4000-a000-00000000000f', 'rsvp-fechado', 'Festa com respostas fechadas',
    (select id from public.event_types where slug = 'aniversario'),
    (select id from public.themes where slug = 'aniversario-festivo'),
    'published', (select id from public.packages where slug = 'essencial'), array['pt'], 'pt',
    '2027-12-20 20:00+00', '2026-01-01 23:59+00',
    '{"celebrant_name":"Bia"}',
    '[{"id":"capa","type":"hero","visible":true,"props":{}},{"id":"rsvp","type":"form","visible":true,"props":{"form_key":"rsvp"}}]'),
  -- Fase 7 (e2e): Exclusivo com lista de convidados, importação, lembretes e galeria.
  ('10000000-0000-4000-a000-000000000010', 'rsvp-exclusivo', 'Casamento Exclusivo (e2e)',
    (select id from public.event_types where slug = 'casamento'),
    (select id from public.themes where slug = 'casamento-minimal'),
    'published', (select id from public.packages where slug = 'exclusivo'), array['pt'], 'pt',
    '2027-10-09 16:00+01', '2027-09-01 23:59+01',
    '{"partner_1_name":"Inês","partner_2_name":"Tomás"}',
    '[{"id":"capa","type":"hero","visible":true,"props":{}},{"id":"rsvp","type":"form","visible":true,"props":{"form_key":"rsvp"}}]');

insert into public.event_members (event_id, user_id, role) values
  ('10000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-000000000002', 'host'),
  ('10000000-0000-4000-a000-00000000000a', '00000000-0000-4000-a000-000000000004', 'viewer'),
  ('10000000-0000-4000-a000-00000000000b', '00000000-0000-4000-a000-000000000003', 'host'),
  ('10000000-0000-4000-a000-00000000000e', '00000000-0000-4000-a000-000000000005', 'host'),
  ('10000000-0000-4000-a000-00000000000e', '00000000-0000-4000-a000-000000000006', 'viewer'),
  ('10000000-0000-4000-a000-000000000010', '00000000-0000-4000-a000-000000000005', 'host');

-- Formulários: copiados do default_rsvp_schema do tipo (como o Studio fará).
insert into public.event_forms (id, event_id, key, kind, title, schema)
select v.id, v.event_id, v.key, t.default_form_kind, v.title, t.default_rsvp_schema
from (values
  ('20000000-0000-4000-a000-00000000000a'::uuid, '10000000-0000-4000-a000-00000000000a'::uuid, 'rsvp',
    '{"pt":"Confirme a sua presença","en":"RSVP"}'::jsonb),
  ('20000000-0000-4000-a000-00000000000b'::uuid, '10000000-0000-4000-a000-00000000000b'::uuid, 'rsvp',
    '{"pt":"Vens?"}'::jsonb),
  ('20000000-0000-4000-a000-00000000000c'::uuid, '10000000-0000-4000-a000-00000000000c'::uuid, 'inscricao',
    '{"pt":"Inscrição"}'::jsonb),
  ('20000000-0000-4000-a000-00000000000e'::uuid, '10000000-0000-4000-a000-00000000000e'::uuid, 'rsvp',
    '{"pt":"Confirme a sua presença"}'::jsonb),
  ('20000000-0000-4000-a000-00000000000f'::uuid, '10000000-0000-4000-a000-00000000000f'::uuid, 'rsvp',
    '{"pt":"Vens?"}'::jsonb),
  ('20000000-0000-4000-a000-000000000010'::uuid, '10000000-0000-4000-a000-000000000010'::uuid, 'rsvp',
    '{"pt":"Confirme a sua presença"}'::jsonb)
) as v (id, event_id, key, title)
join public.events e on e.id = v.event_id
join public.event_types t on t.id = e.event_type_id;

insert into public.submissions (event_id, form_id, data, attending, party_size, locale, origin, consent_at, created_by)
values
  ('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-00000000000a',
    '{"name":"Maria Oliveira","attending":"yes","party_size":2,"menu":"fish","dietary":"Sem glúten"}',
    true, 2, 'pt', 'guest', now(), null),
  ('10000000-0000-4000-a000-00000000000a', '20000000-0000-4000-a000-00000000000a',
    '{"name":"John Smith","attending":"no"}', false, 0, 'en', 'guest', now(), null),
  ('10000000-0000-4000-a000-00000000000b', '20000000-0000-4000-a000-00000000000b',
    '{"name":"Rui Pereira","attending":"yes","party_size":1}', true, 1, 'pt', 'guest', now(), null),
  ('10000000-0000-4000-a000-00000000000e', '20000000-0000-4000-a000-00000000000e',
    '{"name":"Convidada Antiga","attending":"yes","party_size":1,"menu":"meat"}', true, 1, 'pt', 'guest', now(), null);

insert into public.event_internal (event_id, notes, page_password_hash) values
  ('10000000-0000-4000-a000-00000000000a', 'Cliente prefere contacto por WhatsApp.', null),
  ('10000000-0000-4000-a000-00000000000d', null, extensions.crypt('segredo', extensions.gen_salt('bf')));

insert into public.event_revisions (event_id, round, notes) values
  ('10000000-0000-4000-a000-00000000000a', 1, 'Trocar a fotografia de capa.');

insert into public.event_domains (event_id, domain, status) values
  ('10000000-0000-4000-a000-00000000000a', 'teresaepaulo.example', 'pending');

insert into public.domain_registrations (domain, event_domain_id, registrar, purchased_at, renews_at, cost_cents, price_cents)
select 'teresaepaulo.example', id, 'Registrar de teste', '2026-11-01', '2027-11-01', 1200, 2500
from public.event_domains where domain = 'teresaepaulo.example';

insert into public.page_views (event_id, day, views) values
  ('10000000-0000-4000-a000-00000000000a', '2026-11-27', 12),
  ('10000000-0000-4000-a000-00000000000b', '2026-11-27', 3);

insert into public.leads (name, email, event_type_slug, message, consent_at) values
  ('Joana Lopes', 'joana@example.com', 'casamento', 'Gostava de saber mais sobre o pacote Premium.', now());
