-- ─────────────────────────────────────────────────────────────────────────────
-- Leads do site de marketing e contagem agregada de visitas (sem dados pessoais).
-- ─────────────────────────────────────────────────────────────────────────────

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  event_type_slug text,
  event_date date,
  message text,
  locale text not null default 'pt',
  source text, -- ex.: página de origem, campanha
  status text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost', 'spam')),
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index leads_status_created_idx on public.leads (status, created_at desc);

create trigger leads_set_updated_at before update on public.leads
  for each row execute function public.set_updated_at();

create table public.page_views (
  event_id uuid not null references public.events (id) on delete cascade,
  day date not null,
  views integer not null default 0 check (views >= 0),
  primary key (event_id, day)
);

alter table public.leads enable row level security;
alter table public.page_views enable row level security;

revoke all on public.leads, public.page_views from anon, authenticated;
grant select, insert, update, delete on public.leads to authenticated;
grant select on public.page_views to authenticated;

-- Leads entram pela Server Action do site (service role); só o owner os vê.
create policy "leads: só owner" on public.leads for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- Visitas: escrita só pela função track_view(); leitura pelo owner e membros.
create policy "page_views: owner ou membro lê" on public.page_views for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
