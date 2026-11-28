-- ─────────────────────────────────────────────────────────────────────────────
-- Base: extensões, tipos enumerados, privilégios por defeito e helpers genéricos.
-- ─────────────────────────────────────────────────────────────────────────────

create extension if not exists pgcrypto with schema extensions;

-- Defesa em profundidade: o papel `anon` (chave pública no browser) não recebe
-- nenhum privilégio automático em objetos novos do schema public. O que for
-- público é concedido explicitamente, tabela a tabela / função a função.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke execute on functions from anon, public;

create type public.user_role as enum ('owner', 'client');
create type public.event_status as enum ('draft', 'published', 'closed', 'archived');
create type public.member_role as enum ('host', 'viewer');
create type public.form_kind as enum ('rsvp', 'registration', 'custom');
create type public.submission_origin as enum ('guest', 'admin');
create type public.domain_status as enum ('pending', 'verifying', 'active', 'error', 'removed');

-- Mantém `updated_at` atualizado em todas as tabelas que o tenham.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Subdomínios que não podem ser slugs de convite.
-- ESPELHO de src/lib/reserved-slugs.ts (há um teste que garante que são iguais).
create function public.reserved_slugs()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array[
    'www', 'app', 'admin', 'studio', 'api', 'auth', 'mail', 'email', 'smtp', 'demo', 'demos',
    'blog', 'help', 'ajuda', 'suporte', 'support', 'status', 'static', 'assets', 'cdn', 'media',
    'img', 'dev', 'staging', 'preview', 'test', 'docs', 'lacrado', 'convite', 'convites', 'c',
    'sites'
  ]::text[]
$$;

create function public.is_reserved_slug(slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select slug = any (public.reserved_slugs())
$$;

-- Mesmo formato que SLUG_PATTERN em src/lib/reserved-slugs.ts.
create function public.is_valid_slug(slug text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select slug ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])$' and not public.is_reserved_slug(slug)
$$;

-- Lista de línguas de um convite: códigos ISO 639-1 em minúsculas, sem repetidos.
create function public.is_valid_locale_list(locales text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_length(locales, 1), 0) >= 1
    and not exists (select 1 from unnest(locales) l where l !~ '^[a-z]{2}$')
    and (select count(distinct l) from unnest(locales) l) = array_length(locales, 1)
$$;

grant execute on function public.is_valid_slug(text) to anon, authenticated;
grant execute on function public.is_reserved_slug(text) to anon, authenticated;
grant execute on function public.reserved_slugs() to anon, authenticated;
