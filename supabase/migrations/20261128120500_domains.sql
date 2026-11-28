-- ─────────────────────────────────────────────────────────────────────────────
-- Domínios personalizados (pacote Exclusivo). A parte técnica (estado na Vercel,
-- DNS) é visível ao cliente; a parte comercial (custos, renovações) é só do owner.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.event_domains (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  domain text not null check (domain = lower(domain) and domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$'),
  is_primary boolean not null default true,
  redirect_to_primary boolean not null default false, -- ex.: www → apex
  status public.domain_status not null default 'pending',
  verification jsonb not null default '[]', -- registos DNS pedidos pela Vercel
  vercel jsonb not null default '{}',       -- resposta da Vercel Domains API
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (domain)
);

create index event_domains_event_id_idx on public.event_domains (event_id);

create trigger event_domains_set_updated_at before update on public.event_domains
  for each row execute function public.set_updated_at();

create table public.domain_registrations (
  id uuid primary key default gen_random_uuid(),
  domain text not null unique check (domain = lower(domain)),
  event_domain_id uuid references public.event_domains (id) on delete set null,
  registrar text not null,
  purchased_at date,
  renews_at date,
  included_until date, -- fim do período incluído no pacote
  cost_cents integer check (cost_cents >= 0),
  price_cents integer check (price_cents >= 0),
  currency text not null default 'EUR',
  auto_renew boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index domain_registrations_renews_at_idx on public.domain_registrations (renews_at);

create trigger domain_registrations_set_updated_at before update on public.domain_registrations
  for each row execute function public.set_updated_at();

alter table public.event_domains enable row level security;
alter table public.domain_registrations enable row level security;

revoke all on public.event_domains, public.domain_registrations from anon, authenticated;
grant select, insert, update, delete on public.event_domains, public.domain_registrations to authenticated;

create policy "event_domains: owner ou membro lê" on public.event_domains for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "event_domains: owner escreve" on public.event_domains for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

create policy "domain_registrations: só owner" on public.domain_registrations for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
