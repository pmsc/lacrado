-- ─────────────────────────────────────────────────────────────────────────────
-- Convites (events) e o que lhes pertence: membros, formulários, dados internos,
-- rondas de revisão.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (public.is_valid_slug(slug)),
  title text not null,                                   -- nome interno, ex.: "Casamento Teresa & Paulo"
  event_type_id uuid not null references public.event_types (id),
  theme_id uuid references public.themes (id) on delete set null,
  theme_overrides jsonb not null default '{}' check (jsonb_typeof(theme_overrides) = 'object'),
  -- Dados do evento, validados pelo field_schema do tipo (copiado no momento da criação).
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object'),
  -- Instâncias de blocos, por ordem: [{ id, type, visible, props }].
  blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
  status public.event_status not null default 'draft',
  package_id uuid references public.packages (id),
  -- Extras avulsos que se somam (ou sobrepõem) às features do pacote.
  features jsonb not null default '{}' check (jsonb_typeof(features) = 'object'),
  locales text[] not null default array['pt'] check (public.is_valid_locale_list(locales)),
  default_locale text not null default 'pt',
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text not null default 'Europe/Lisbon',
  rsvp_deadline timestamptz,
  -- Preferências que o cliente pode gerir (notificações, resumo diário…).
  settings jsonb not null default '{}' check (jsonb_typeof(settings) = 'object'),
  published_at timestamptz,
  -- Até quando o convite fica online e quando os dados dos convidados são
  -- anonimizados (RGPD). Calculados a partir da data e do pacote se não forem definidos.
  online_until timestamptz,
  data_retention_until timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_default_locale_in_locales check (default_locale = any (locales)),
  constraint events_dates_order check (ends_at is null or starts_at is null or ends_at >= starts_at)
);

create index events_status_idx on public.events (status);
create index events_starts_at_idx on public.events (starts_at);
create index events_event_type_id_idx on public.events (event_type_id);

create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

-- published_at automático + datas de retenção a partir do pacote.
create function public.events_derive_dates()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  months integer;
  base timestamptz;
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;

  base = coalesce(new.ends_at, new.starts_at);
  if base is not null and new.package_id is not null and (
    tg_op = 'INSERT'
    or new.starts_at is distinct from old.starts_at
    or new.ends_at is distinct from old.ends_at
    or new.package_id is distinct from old.package_id
  ) then
    select online_months into months from public.packages where id = new.package_id;
    if tg_op = 'INSERT' and new.online_until is not null then
      null; -- valor explícito na criação: respeitar
    else
      new.online_until = base + make_interval(months => months);
    end if;
    if tg_op = 'INSERT' and new.data_retention_until is not null then
      null;
    else
      new.data_retention_until = new.online_until;
    end if;
  end if;
  return new;
end;
$$;

create trigger events_derive_dates
  before insert or update on public.events
  for each row execute function public.events_derive_dates();

-- Quem pode ver/gerir o convite do lado do cliente (ex.: os dois noivos).
create table public.event_members (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'host',
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index event_members_user_id_idx on public.event_members (user_id);

-- Formulários do convite (RSVP, inscrição, outros). Um convite pode ter vários.
create table public.event_forms (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9][a-z0-9_-]*$'),
  kind public.form_kind not null default 'rsvp',
  title jsonb not null default '{}',                       -- Localized
  schema jsonb not null default '{"version":1,"fields":[]}', -- FieldSchema
  is_active boolean not null default true,
  opens_at timestamptz,
  closes_at timestamptz,              -- NULL = usa events.rsvp_deadline
  capacity integer check (capacity > 0), -- vagas (workshops); NULL = sem limite
  settings jsonb not null default '{}' check (jsonb_typeof(settings) = 'object'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, key),
  unique (id, event_id) -- permite a FK composta em submissions
);

create trigger event_forms_set_updated_at before update on public.event_forms
  for each row execute function public.set_updated_at();

-- Dados só do owner: notas internas, password da página (hash), preço acordado.
create table public.event_internal (
  event_id uuid primary key references public.events (id) on delete cascade,
  notes text,
  client_contact jsonb not null default '{}',
  agreed_price_cents integer check (agreed_price_cents >= 0),
  page_password_hash text, -- bcrypt (pgcrypto); verificado só por get_public_event()
  updated_at timestamptz not null default now()
);

create trigger event_internal_set_updated_at before update on public.event_internal
  for each row execute function public.set_updated_at();

-- Rondas de revisão consumidas (o pacote define quantas estão incluídas).
create table public.event_revisions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  round integer not null check (round > 0),
  notes text,
  is_extra boolean not null default false, -- ronda extra paga à parte
  requested_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (event_id, round)
);

-- Helpers de permissão (SECURITY DEFINER para evitar recursão de RLS em event_members).
create function public.is_event_member(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.event_members
    where event_id = p_event_id and user_id = (select auth.uid())
  )
$$;

create function public.is_event_host(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.event_members
    where event_id = p_event_id and user_id = (select auth.uid()) and role = 'host'
  )
$$;

grant execute on function public.is_event_member(uuid) to authenticated;
grant execute on function public.is_event_host(uuid) to authenticated;

alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.event_forms enable row level security;
alter table public.event_internal enable row level security;
alter table public.event_revisions enable row level security;

revoke all on public.events, public.event_members, public.event_forms,
  public.event_internal, public.event_revisions from anon, authenticated;
grant select, insert, update, delete on public.events, public.event_members, public.event_forms,
  public.event_internal, public.event_revisions to authenticated;

-- events: membros leem o seu; só o owner escreve.
create policy "events: owner ou membro lê" on public.events for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(id));
create policy "events: owner escreve" on public.events for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- event_members: membros veem os outros membros do mesmo convite; só o owner gere.
create policy "event_members: owner ou membro do evento lê" on public.event_members
  for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "event_members: owner escreve" on public.event_members for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- event_forms: membros leem (para montar a tabela de respostas); só o owner escreve.
create policy "event_forms: owner ou membro lê" on public.event_forms for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "event_forms: owner escreve" on public.event_forms for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- event_internal e event_revisions: só o owner.
create policy "event_internal: só owner" on public.event_internal for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy "event_revisions: só owner" on public.event_revisions for all to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- Define (ou remove, com NULL) a password da página do convite. Só o owner.
create function public.set_event_password(p_event_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_owner() then
    raise exception 'Apenas o owner pode definir a password do convite.' using errcode = '42501';
  end if;
  insert into public.event_internal (event_id, page_password_hash)
  values (
    p_event_id,
    case when p_password is null or p_password = '' then null
         else extensions.crypt(p_password, extensions.gen_salt('bf')) end
  )
  on conflict (event_id) do update set page_password_hash = excluded.page_password_hash;
end;
$$;

grant execute on function public.set_event_password(uuid, text) to authenticated;
