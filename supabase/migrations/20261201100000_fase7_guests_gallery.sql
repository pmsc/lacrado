-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 7: lista de convidados com links pessoais (e grupos), abertura do convite,
-- galeria pós-evento e anonimização RGPD depois de `data_retention_until`.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.guest_groups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (event_id, name)
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  group_id uuid references public.guest_groups (id) on delete set null,
  name text not null check (length(trim(name)) between 1 and 120),
  email text check (email is null or (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  phone text check (phone is null or length(phone) <= 30),
  max_party integer not null default 1 check (max_party between 1 and 50),
  locale text check (locale is null or locale ~ '^[a-z]{2}$'),
  notes text check (notes is null or length(notes) <= 1000),
  -- Link pessoal: …/?g=<token>. Aleatório e não adivinhável (128 bits).
  token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  opened_at timestamptz,
  last_opened_at timestamptz,
  open_count integer not null default 0,
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guests_event_id_idx on public.guests (event_id);
create trigger guests_set_updated_at before update on public.guests
  for each row execute function public.set_updated_at();

-- A coluna já existia (Fase 1); passa a ter FK e no máximo uma resposta por convidado e formulário.
alter table public.submissions
  add constraint submissions_guest_id_fkey foreign key (guest_id) references public.guests (id) on delete set null;
create unique index submissions_one_per_guest_idx on public.submissions (form_id, guest_id)
  where guest_id is not null and deleted_at is null;

create table public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  path text not null unique check (path ~ '^events/[0-9a-f-]{36}/galeria/'),
  caption text check (caption is null or length(caption) <= 200),
  sort integer not null default 0,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index event_photos_event_idx on public.event_photos (event_id, sort, created_at);

alter table public.events add column data_purged_at timestamptz;

-- ── RLS: owner tudo; membros leem; anfitriões (host) escrevem ────────────────
alter table public.guest_groups enable row level security;
alter table public.guests enable row level security;
alter table public.event_photos enable row level security;

revoke all on public.guest_groups, public.guests, public.event_photos from anon, authenticated;
grant select, insert, update, delete on public.guest_groups, public.guests, public.event_photos to authenticated;

create policy "guest_groups: owner ou membro lê" on public.guest_groups for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "guest_groups: owner ou host escreve" on public.guest_groups for all to authenticated
  using ((select public.is_owner()) or public.is_event_host(event_id))
  with check ((select public.is_owner()) or public.is_event_host(event_id));

create policy "guests: owner ou membro lê" on public.guests for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "guests: owner ou host escreve" on public.guests for all to authenticated
  using ((select public.is_owner()) or public.is_event_host(event_id))
  with check ((select public.is_owner()) or public.is_event_host(event_id));

create policy "event_photos: owner ou membro lê" on public.event_photos for select to authenticated
  using ((select public.is_owner()) or public.is_event_member(event_id));
create policy "event_photos: owner ou host escreve" on public.event_photos for all to authenticated
  using ((select public.is_owner()) or public.is_event_host(event_id))
  with check ((select public.is_owner()) or public.is_event_host(event_id));

-- ── Link pessoal: o convidado abre o convite ────────────────────────────────
-- Devolve o nome e o máximo de pessoas; com p_track, regista a abertura.
create function public.guest_open(p_slug text, p_token text, p_track boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  g public.guests;
begin
  select gu.* into g
  from public.guests gu
  join public.events e on e.id = gu.event_id
  where e.slug = p_slug and e.status in ('published', 'closed') and gu.token = p_token;
  if not found then
    return null;
  end if;
  if p_track then
    update public.guests
    set opened_at = coalesce(opened_at, now()), last_opened_at = now(), open_count = open_count + 1
    where id = g.id;
  end if;
  return jsonb_build_object(
    'name', g.name,
    'max_party', g.max_party,
    'locale', g.locale,
    'responded', exists (
      select 1 from public.submissions s where s.guest_id = g.id and s.deleted_at is null)
  );
end;
$$;

-- ── submit_form com convidado (substitui a versão da Fase 3) ────────────────
drop function public.submit_form(text, text, jsonb, boolean, integer, text, boolean, text, timestamptz, text);

create function public.submit_form(
  p_slug text,
  p_form_key text,
  p_data jsonb,
  p_attending boolean,
  p_party_size integer,
  p_locale text,
  p_consent boolean,
  p_token_hash text,
  p_token_expires_at timestamptz,
  p_password text default null,
  p_guest_token text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
  f public.event_forms;
  g public.guests;
  pw_hash text;
  state text;
  new_id uuid;
begin
  select * into e from public.events where slug = p_slug and status in ('published', 'closed');
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select page_password_hash into pw_hash from public.event_internal where event_id = e.id;
  if pw_hash is not null
     and (p_password is null or extensions.crypt(p_password, pw_hash) <> pw_hash) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  -- Lock: duas respostas ao mesmo tempo não ultrapassam as vagas.
  select * into f from public.event_forms
  where event_id = e.id and key = p_form_key
  for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  state := public.form_window_state(f, e);
  if state <> 'open' then
    return jsonb_build_object('ok', false, 'error', state);
  end if;

  if not coalesce(p_consent, false) then
    return jsonb_build_object('ok', false, 'error', 'consent_required');
  end if;

  -- Link pessoal: uma resposta por convidado e no máximo `max_party` pessoas.
  -- Um token desconhecido é ignorado (a resposta fica como a de um convidado genérico).
  if p_guest_token is not null then
    select * into g from public.guests where event_id = e.id and token = p_guest_token;
    if found then
      if exists (
        select 1 from public.submissions
        where form_id = f.id and guest_id = g.id and deleted_at is null
      ) then
        return jsonb_build_object('ok', false, 'error', 'already_answered');
      end if;
      if p_attending is distinct from false and coalesce(p_party_size, 1) > g.max_party then
        return jsonb_build_object('ok', false, 'error', 'too_many', 'max', g.max_party);
      end if;
    end if;
  end if;

  if f.capacity is not null and p_attending is distinct from false
     and public.form_seats_used(f.id) + coalesce(p_party_size, 1) > f.capacity then
    return jsonb_build_object('ok', false, 'error', 'full');
  end if;

  insert into public.submissions (
    event_id, form_id, guest_id, data, attending, party_size, locale, origin, consent_at, created_by
  )
  values (
    e.id, f.id, g.id, coalesce(p_data, '{}'), p_attending, p_party_size, p_locale, 'guest', now(), null
  )
  returning id into new_id;

  if p_token_hash is not null then
    insert into public.submission_tokens (submission_id, token_hash, expires_at)
    values (new_id, p_token_hash, p_token_expires_at);
  end if;

  return jsonb_build_object('ok', true, 'id', new_id, 'event_id', e.id, 'form_id', f.id);
end;
$$;

-- ── RGPD: anonimizar os dados de um convite depois do prazo de retenção ─────
-- Mantém só números agregados (presença e nº de pessoas das respostas, visitas por dia).
-- Os ficheiros da galeria são apagados pela tarefa diária (API do Storage) antes desta chamada.
create function public.purge_event_data(p_event_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  n_sub integer;
  n_guest integer;
  n_photo integer;
begin
  if not exists (
    select 1 from public.events
    where id = p_event_id and data_retention_until is not null and data_retention_until < now()
  ) then
    return jsonb_build_object('ok', false, 'error', 'not_expired');
  end if;

  delete from public.submission_tokens t using public.submissions s
  where t.submission_id = s.id and s.event_id = p_event_id;
  update public.submissions
  set data = '{}', guest_id = null, consent_at = null, locale = null, created_by = null, updated_by = null
  where event_id = p_event_id;
  get diagnostics n_sub = row_count;
  delete from public.guests where event_id = p_event_id;
  get diagnostics n_guest = row_count;
  delete from public.guest_groups where event_id = p_event_id;
  delete from public.event_photos where event_id = p_event_id;
  get diagnostics n_photo = row_count;
  update public.events set data_purged_at = now() where id = p_event_id;

  return jsonb_build_object('ok', true, 'submissions', n_sub, 'guests', n_guest, 'photos', n_photo);
end;
$$;

revoke execute on function public.guest_open(text, text, boolean) from public, anon, authenticated;
revoke execute on function public.submit_form(text, text, jsonb, boolean, integer, text, boolean, text, timestamptz, text, text) from public, anon, authenticated;
revoke execute on function public.purge_event_data(uuid) from public, anon, authenticated;
grant execute on function public.guest_open(text, text, boolean) to service_role;
grant execute on function public.submit_form(text, text, jsonb, boolean, integer, text, boolean, text, timestamptz, text, text) to service_role;
grant execute on function public.purge_event_data(uuid) to service_role;

-- ── Preferências do anfitrião: + lembretes (on/off e dias antes do prazo) ────
create or replace function public.update_event_settings(p_event_id uuid, p_settings jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_bool constant text[] := array['notify_each_response', 'daily_digest', 'reminders_enabled'];
  clean jsonb := '{}';
  k text;
  result jsonb;
begin
  if not (public.is_owner() or public.is_event_host(p_event_id)) then
    raise exception 'Sem permissão para alterar este convite.' using errcode = '42501';
  end if;
  for k in select jsonb_object_keys(coalesce(p_settings, '{}')) loop
    if k = any (allowed_bool) and jsonb_typeof(p_settings -> k) = 'boolean' then
      clean := clean || jsonb_build_object(k, p_settings -> k);
    elsif k = 'reminder_days' and jsonb_typeof(p_settings -> k) = 'number'
          and (p_settings ->> k)::numeric between 1 and 30 then
      clean := clean || jsonb_build_object(k, round((p_settings ->> k)::numeric)::int);
    end if;
  end loop;
  update public.events set settings = settings || clean where id = p_event_id
  returning settings into result;
  return result;
end;
$$;
