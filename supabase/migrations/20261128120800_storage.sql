-- ─────────────────────────────────────────────────────────────────────────────
-- Storage: imagens dos convites e assets dos temas.
-- Buckets públicos (URL estável, servida por CDN e otimizada pelo next/image); os
-- caminhos começam pelo id do convite/tema. Só o owner carrega, altera ou apaga.
-- ─────────────────────────────────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('event-media', 'event-media', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif']),
  ('theme-assets', 'theme-assets', true, 5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "storage: owner lista os ficheiros dos convites e temas"
  on storage.objects for select to authenticated
  using (bucket_id in ('event-media', 'theme-assets') and (select public.is_owner()));

create policy "storage: owner carrega ficheiros"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('event-media', 'theme-assets') and (select public.is_owner()));

create policy "storage: owner altera ficheiros"
  on storage.objects for update to authenticated
  using (bucket_id in ('event-media', 'theme-assets') and (select public.is_owner()))
  with check (bucket_id in ('event-media', 'theme-assets') and (select public.is_owner()));

create policy "storage: owner apaga ficheiros"
  on storage.objects for delete to authenticated
  using (bucket_id in ('event-media', 'theme-assets') and (select public.is_owner()));
