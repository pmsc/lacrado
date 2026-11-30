-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 6: domínios personalizados. O proxy da app resolve "host → convite" com
-- esta função (chave pública): devolve só o slug (já público no subdomínio) e,
-- para domínios secundários (ex.: www), o domínio principal para onde redirecionar.
-- ─────────────────────────────────────────────────────────────────────────────

alter table public.event_domains add column verified_at timestamptz;

create function public.resolve_custom_domain(p_host text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', e.slug,
    'redirect_to', case
      -- O principal é o apex deste www (`www.ana.pt` → `ana.pt`); senão, outro principal ativo.
      when d.redirect_to_primary then (
        select p.domain from public.event_domains p
        where p.event_id = d.event_id and p.is_primary and p.status = 'active' and p.id <> d.id
        order by ('www.' || p.domain = d.domain) desc, p.created_at limit 1)
    end
  )
  from public.event_domains d
  join public.events e on e.id = d.event_id
  where d.domain = lower(p_host)
    and d.status = 'active'
    and e.status in ('published', 'closed')
  limit 1
$$;

revoke execute on function public.resolve_custom_domain(text) from public;
grant execute on function public.resolve_custom_domain(text) to anon, authenticated, service_role;
