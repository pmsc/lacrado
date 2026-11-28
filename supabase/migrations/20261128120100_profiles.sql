-- ─────────────────────────────────────────────────────────────────────────────
-- Perfis (1:1 com auth.users) e papel global: owner (dono da plataforma) | client.
-- ─────────────────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.user_role not null default 'client',
  locale text not null default 'pt' check (locale in ('pt', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Perfil de cada utilizador. O papel só é alterável com a service role (script owner:promote).';

create unique index profiles_email_key on public.profiles (lower(email));

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil quando um utilizador é criado no Auth (sempre como client).
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), nullif(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Mantém o email do perfil igual ao do Auth.
create function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- O utilizador autenticado é o dono da plataforma?
-- SECURITY DEFINER para poder ser usada dentro das policies sem recursão de RLS.
create function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'owner'
  )
$$;

grant execute on function public.is_owner() to authenticated;

-- Ninguém autenticado muda o papel de um perfil (nem o próprio, nem o owner pela API):
-- promoções fazem-se com a service role. Os privilégios de coluna abaixo já o impedem;
-- este trigger é uma segunda barreira.
create function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and current_user in ('authenticated', 'anon') then
    raise exception 'Não é permitido alterar o papel de um utilizador.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select, delete on public.profiles to authenticated;
grant update (full_name, locale) on public.profiles to authenticated;

create policy "profiles: o próprio ou o owner lê"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_owner()));

create policy "profiles: o próprio ou o owner edita"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_owner()))
  with check (id = (select auth.uid()) or (select public.is_owner()));

create policy "profiles: só o owner apaga"
  on public.profiles for delete to authenticated
  using ((select public.is_owner()));
