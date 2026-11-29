-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 3: respostas dos convidados (RSVP, inscrições) e preferências do anfitrião.
--
-- As respostas públicas NÃO entram por insert direto: o servidor (Next.js, service
-- role) valida os dados com o schema do formulário e o anti-spam, e chama estas
-- funções, que garantem as regras que dependem da BD de forma atómica:
--   - convite publicado (e password correta, se tiver), formulário ativo;
--   - janela de respostas (opens_at / closes_at ou o prazo do convite);
--   - vagas (capacity), com lock na linha do formulário para não haver corridas.
-- O link de edição do convidado usa um token aleatório: só o hash SHA-256 fica aqui.
-- ─────────────────────────────────────────────────────────────────────────────

-- Estado da janela de respostas de um formulário, agora.
create function public.form_window_state(f public.event_forms, e public.events)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when e.status <> 'published' or not f.is_active then 'closed'
    when f.opens_at is not null and now() < f.opens_at then 'not_open'
    when coalesce(f.closes_at, e.rsvp_deadline) is not null
      and now() > coalesce(f.closes_at, e.rsvp_deadline) then 'closed'
    else 'open'
  end
$$;

-- Lugares ocupados num formulário (respostas que não dizem "não vou").
create function public.form_seats_used(p_form_id uuid, p_exclude uuid default null)
returns integer
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(coalesce(s.party_size, 1)), 0)::integer
  from public.submissions s
  where s.form_id = p_form_id
    and s.deleted_at is null
    and s.attending is distinct from false
    and (p_exclude is null or s.id <> p_exclude)
$$;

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
  p_password text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
  f public.event_forms;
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

  if f.capacity is not null and p_attending is distinct from false
     and public.form_seats_used(f.id) + coalesce(p_party_size, 1) > f.capacity then
    return jsonb_build_object('ok', false, 'error', 'full');
  end if;

  insert into public.submissions (
    event_id, form_id, data, attending, party_size, locale, origin, consent_at, created_by
  )
  values (
    e.id, f.id, coalesce(p_data, '{}'), p_attending, p_party_size, p_locale, 'guest', now(), null
  )
  returning id into new_id;

  if p_token_hash is not null then
    insert into public.submission_tokens (submission_id, token_hash, expires_at)
    values (new_id, p_token_hash, p_token_expires_at);
  end if;

  return jsonb_build_object('ok', true, 'id', new_id, 'event_id', e.id, 'form_id', f.id);
end;
$$;

-- Resposta a partir do link de edição (para mostrar o formulário preenchido).
create function public.get_submission_by_token(p_token_hash text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  s public.submissions;
  f public.event_forms;
  e public.events;
begin
  select sub.* into s
  from public.submission_tokens t
  join public.submissions sub on sub.id = t.submission_id
  where t.token_hash = p_token_hash and t.expires_at > now() and sub.deleted_at is null;
  if not found then
    return null;
  end if;
  select * into f from public.event_forms where id = s.form_id;
  select * into e from public.events where id = s.event_id;
  return jsonb_build_object(
    'id', s.id,
    'slug', e.slug,
    'form_key', f.key,
    'data', s.data,
    'locale', s.locale,
    'editable', public.form_window_state(f, e) = 'open'
  );
end;
$$;

create function public.update_submission_by_token(
  p_token_hash text,
  p_data jsonb,
  p_attending boolean,
  p_party_size integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.submissions;
  f public.event_forms;
  e public.events;
  state text;
begin
  select sub.* into s
  from public.submission_tokens t
  join public.submissions sub on sub.id = t.submission_id
  where t.token_hash = p_token_hash and t.expires_at > now() and sub.deleted_at is null;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  select * into f from public.event_forms where id = s.form_id for update;
  select * into e from public.events where id = s.event_id;
  state := public.form_window_state(f, e);
  if state <> 'open' then
    return jsonb_build_object('ok', false, 'error', state);
  end if;

  if f.capacity is not null and p_attending is distinct from false
     and public.form_seats_used(f.id, s.id) + coalesce(p_party_size, 1) > f.capacity then
    return jsonb_build_object('ok', false, 'error', 'full');
  end if;

  update public.submissions
  set data = coalesce(p_data, '{}'), attending = p_attending, party_size = p_party_size
  where id = s.id;

  return jsonb_build_object('ok', true, 'id', s.id, 'event_id', e.id, 'form_id', f.id);
end;
$$;

revoke execute on function public.form_window_state(public.event_forms, public.events) from public, anon, authenticated;
revoke execute on function public.form_seats_used(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.submit_form(text, text, jsonb, boolean, integer, text, boolean, text, timestamptz, text) from public, anon, authenticated;
revoke execute on function public.get_submission_by_token(text) from public, anon, authenticated;
revoke execute on function public.update_submission_by_token(text, jsonb, boolean, integer) from public, anon, authenticated;
grant execute on function public.submit_form(text, text, jsonb, boolean, integer, text, boolean, text, timestamptz, text) to service_role;
grant execute on function public.get_submission_by_token(text) to service_role;
grant execute on function public.update_submission_by_token(text, jsonb, boolean, integer) to service_role;

-- Preferências do anfitrião (events.settings): só estas chaves, só hosts e owner.
create function public.update_event_settings(p_event_id uuid, p_settings jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed constant text[] := array['notify_each_response', 'daily_digest'];
  clean jsonb := '{}';
  k text;
  result jsonb;
begin
  if not (public.is_owner() or public.is_event_host(p_event_id)) then
    raise exception 'Sem permissão para alterar este convite.' using errcode = '42501';
  end if;
  for k in select jsonb_object_keys(coalesce(p_settings, '{}')) loop
    if k = any (allowed) and jsonb_typeof(p_settings -> k) = 'boolean' then
      clean := clean || jsonb_build_object(k, p_settings -> k);
    end if;
  end loop;
  update public.events set settings = settings || clean where id = p_event_id
  returning settings into result;
  return result;
end;
$$;

revoke execute on function public.update_event_settings(uuid, jsonb) from public, anon;
grant execute on function public.update_event_settings(uuid, jsonb) to authenticated;

-- Demos: pacotes que incluem tudo o que mostram (as features passam a ser respeitadas
-- pelo motor de convites — abertura com selo só no Exclusivo, contagem no Premium…).
update public.events
set package_id = (select id from public.packages where slug = 'exclusivo')
where slug in ('demo-casamento', 'demo-casamento-romantico', 'demo-casamento-minimal', 'demo-casamento-boho');

update public.events
set package_id = (select id from public.packages where slug = 'premium')
where slug in ('demo-aniversario', 'demo-aniversario-noturno', 'demo-aniversario-pastel');
