-- ─────────────────────────────────────────────────────────────────────────────
-- Catálogo editável no Studio: pacotes, tipos de evento e temas.
-- Os campos JSONB seguem os formatos validados por Zod em src/features/*
-- (Localized, FieldSchema, BlockInstance[], ThemeTokens).
-- ─────────────────────────────────────────────────────────────────────────────

create table public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name jsonb not null,                       -- Localized
  description jsonb not null default '{}',   -- Localized
  -- Preço em cêntimos. NULL = ainda por definir (o site mostra price_label).
  price_cents integer check (price_cents >= 0),
  price_label jsonb not null default '{}',   -- Localized (ex.: "PLACEHOLDER — preço a definir")
  currency text not null default 'EUR',
  -- Feature flags do pacote (chaves em src/lib/features.ts).
  features jsonb not null default '{}' check (jsonb_typeof(features) = 'object'),
  online_months integer not null check (online_months > 0),
  revision_rounds integer check (revision_rounds >= 0), -- NULL = ilimitadas
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.event_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name jsonb not null,                        -- Localized
  description jsonb not null default '{}',    -- Localized
  icon text,
  field_schema jsonb not null default '{"version":1,"fields":[]}',        -- FieldSchema (formulário do Studio)
  default_blocks jsonb not null default '[]' check (jsonb_typeof(default_blocks) = 'array'),
  default_rsvp_schema jsonb not null default '{"version":1,"fields":[]}', -- FieldSchema
  default_form_kind public.form_kind not null default 'rsvp',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.themes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name jsonb not null,                         -- Localized
  -- NULL = tema universal (serve qualquer tipo de evento).
  event_type_id uuid references public.event_types (id) on delete set null,
  tokens jsonb not null check (jsonb_typeof(tokens) = 'object'), -- ThemeTokens
  preview_image_path text,                     -- caminho no bucket theme-assets
  is_custom boolean not null default false,    -- criado à medida para um convite
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index themes_event_type_id_idx on public.themes (event_type_id);

create trigger packages_set_updated_at before update on public.packages
  for each row execute function public.set_updated_at();
create trigger event_types_set_updated_at before update on public.event_types
  for each row execute function public.set_updated_at();
create trigger themes_set_updated_at before update on public.themes
  for each row execute function public.set_updated_at();

alter table public.packages enable row level security;
alter table public.event_types enable row level security;
alter table public.themes enable row level security;

revoke all on public.packages, public.event_types, public.themes from anon, authenticated;
grant select on public.packages, public.event_types, public.themes to anon, authenticated;
grant insert, update, delete on public.packages, public.event_types, public.themes to authenticated;

-- Leitura pública só do que está ativo (o site de marketing mostra pacotes, tipos e temas).
-- Temas à medida (is_custom) não aparecem no catálogo público.
create policy "packages: ativos são públicos; owner vê tudo"
  on public.packages for select to anon, authenticated
  using (is_active or (select public.is_owner()));

create policy "event_types: ativos são públicos; owner vê tudo"
  on public.event_types for select to anon, authenticated
  using (is_active or (select public.is_owner()));

create policy "themes: ativos e não personalizados são públicos; owner vê tudo"
  on public.themes for select to anon, authenticated
  using ((is_active and not is_custom) or (select public.is_owner()));

create policy "packages: owner escreve" on public.packages for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "event_types: owner escreve" on public.event_types for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "themes: owner escreve" on public.themes for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
