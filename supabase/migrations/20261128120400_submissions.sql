-- ─────────────────────────────────────────────────────────────────────────────
-- Respostas aos formulários (RSVP, inscrições…).
-- Os convidados nunca escrevem diretamente: entram por Server Action (Zod + rate
-- limit + anti-spam) com a service role. Os anfitriões gerem-nas no admin.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  form_id uuid not null,
  guest_id uuid, -- FK para guests na Fase 7 (links pessoais)
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  -- Campos normalizados para estatísticas (extraídos de data.attending / data.party_size).
  attending boolean,
  party_size integer check (party_size >= 0),
  locale text,
  origin public.submission_origin not null default 'guest',
  consent_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz, -- soft delete
  -- O formulário tem de pertencer ao mesmo convite.
  foreign key (form_id, event_id) references public.event_forms (id, event_id) on delete cascade
);

create index submissions_event_created_idx on public.submissions (event_id, created_at desc)
  where deleted_at is null;
create index submissions_form_id_idx on public.submissions (form_id);

create trigger submissions_set_updated_at before update on public.submissions
  for each row execute function public.set_updated_at();

create function public.submissions_set_updated_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_by = auth.uid();
  return new;
end;
$$;

create trigger submissions_set_updated_by before update on public.submissions
  for each row execute function public.submissions_set_updated_by();

-- Tokens dos links mágicos "editar a minha resposta" (só o hash; nunca exposto à API).
create table public.submission_tokens (
  submission_id uuid primary key references public.submissions (id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.submissions enable row level security;
alter table public.submission_tokens enable row level security;

revoke all on public.submissions, public.submission_tokens from anon, authenticated;
grant select, insert, update, delete on public.submissions to authenticated;
-- submission_tokens: sem privilégios para anon/authenticated (só service role).

create policy "submissions: owner ou membro lê" on public.submissions for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));

-- Anfitriões (host) adicionam entradas manuais (origin = 'admin'); viewers não escrevem.
create policy "submissions: owner ou host insere" on public.submissions for insert to authenticated
  with check (
    (select public.is_owner())
    or (public.is_event_host(event_id) and origin = 'admin')
  );

-- Anfitriões editam e fazem soft delete (deleted_at) das respostas do seu convite.
create policy "submissions: owner ou host edita" on public.submissions for update to authenticated
  using ((select public.is_owner()) or public.is_event_host(event_id))
  with check ((select public.is_owner()) or public.is_event_host(event_id));

-- Apagar de vez só o owner (o cliente usa soft delete).
create policy "submissions: só o owner apaga" on public.submissions for delete to authenticated
  using ((select public.is_owner()));
