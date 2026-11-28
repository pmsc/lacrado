-- ─────────────────────────────────────────────────────────────────────────────
-- API pública dos convites. As páginas públicas NÃO leem tabelas: chamam estas
-- funções a partir do servidor (Next.js, service role), que devolvem só os campos
-- públicos de convites publicados. Não são executáveis com a chave pública (anon),
-- para que a password de um convite não possa ser atacada por força bruta fora do
-- rate limit da aplicação.
-- ─────────────────────────────────────────────────────────────────────────────

create function public.get_public_event(p_slug text, p_password text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e public.events;
  pw_hash text;
begin
  select * into e
  from public.events
  where slug = p_slug and status in ('published', 'closed');

  if not found then
    return null;
  end if;

  select page_password_hash into pw_hash from public.event_internal where event_id = e.id;

  -- Página protegida e password em falta/errada: só o mínimo para mostrar o ecrã de password.
  if pw_hash is not null
     and (p_password is null or extensions.crypt(p_password, pw_hash) <> pw_hash) then
    return jsonb_build_object(
      'slug', e.slug,
      'locked', true,
      'locales', to_jsonb(e.locales),
      'default_locale', e.default_locale
    );
  end if;

  return jsonb_build_object(
    'id', e.id,
    'slug', e.slug,
    'locked', false,
    'status', e.status,
    'event_type', (select t.slug from public.event_types t where t.id = e.event_type_id),
    'theme', (
      select jsonb_build_object('slug', th.slug, 'tokens', th.tokens)
      from public.themes th where th.id = e.theme_id
    ),
    'theme_overrides', e.theme_overrides,
    'details', e.details,
    'blocks', e.blocks,
    'features', coalesce(
      (select p.features from public.packages p where p.id = e.package_id), '{}'::jsonb
    ) || e.features,
    'locales', to_jsonb(e.locales),
    'default_locale', e.default_locale,
    'starts_at', e.starts_at,
    'ends_at', e.ends_at,
    'timezone', e.timezone,
    'rsvp_deadline', e.rsvp_deadline,
    'has_password', pw_hash is not null,
    'forms', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', f.id,
          'key', f.key,
          'kind', f.kind,
          'title', f.title,
          'schema', f.schema,
          'opens_at', f.opens_at,
          'closes_at', coalesce(f.closes_at, e.rsvp_deadline),
          'capacity', f.capacity
        )
        order by f.sort_order, f.created_at
      )
      from public.event_forms f
      where f.event_id = e.id and f.is_active
    ), '[]'::jsonb)
  );
end;
$$;

-- Conta uma visita (agregada por dia, sem dados pessoais) a um convite publicado.
create function public.track_view(p_slug text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.page_views (event_id, day, views)
  select e.id, (now() at time zone 'Europe/Lisbon')::date, 1
  from public.events e
  where e.slug = p_slug and e.status in ('published', 'closed')
  on conflict (event_id, day) do update set views = public.page_views.views + 1
$$;

revoke execute on function public.get_public_event(text, text) from public, anon, authenticated;
revoke execute on function public.track_view(text) from public, anon, authenticated;
grant execute on function public.get_public_event(text, text) to service_role;
grant execute on function public.track_view(text) to service_role;
