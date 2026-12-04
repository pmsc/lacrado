-- ─────────────────────────────────────────────────────────────────────────────
-- Nova marca: RSVP Studio (antes "Lacrado"). Só muda o que se vê; os slugs e os
-- identificadores internos ficam (ver docs/ARCHITECTURE.md → "Nova marca").
-- ─────────────────────────────────────────────────────────────────────────────

-- O tema universal deixa de ter o nome da marca antiga (o slug mantém-se).
update public.themes
set name = '{"pt": "Clássico", "en": "Classic"}'::jsonb
where slug = 'lacrado-classico';

-- Demos públicas: título interno e o código de desconto fictício do alojamento.
update public.events
set title = replace(title, 'Lacrado clássico', 'Clássico'),
    details = replace(replace(details::text, 'Código LACRADO', 'Código RSVP10'), 'Code LACRADO', 'Code RSVP10')::jsonb
where slug like 'demo-%';

-- Slugs reservados: + os do novo nome. ESPELHO de src/lib/reserved-slugs.ts.
create or replace function public.reserved_slugs()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'www', 'app', 'admin', 'studio', 'api', 'auth', 'mail', 'email', 'smtp', 'demo', 'demos',
    'blog', 'help', 'ajuda', 'suporte', 'support', 'status', 'static', 'assets', 'cdn', 'media',
    'img', 'dev', 'staging', 'preview', 'test', 'docs', 'lacrado', 'convite', 'convites', 'c',
    'sites', 'rsvp', 'rsvpstudio', 'rsvp-studio'
  ]::text[]
$$;
