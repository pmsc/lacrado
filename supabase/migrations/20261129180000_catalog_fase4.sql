-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 4: catálogo para os restantes tipos de evento.
--  - 3 temas por tipo: Noivado, Batizado, Churrasco (descontraídos), Workshop e
--    Corporativo (profissionais). Contraste AA verificado em tests/unit/theme-catalog.test.ts.
--  - Presets com os blocos novos `people` (formadores, oradores, padrinhos) e `info`
--    (preço, vagas, materiais, o que levar), para mostrar dados que os tipos já pedem.
-- Migration de DADOS e idempotente. Só altera os presets dos tipos (os convites já
-- criados guardam a sua própria cópia dos blocos e não mudam).
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.themes (slug, name, event_type_id, tokens, sort_order)
select v.slug, v.name, (select id from public.event_types where slug = v.type_slug), v.tokens, v.sort_order
from (values
  ('noivado-promessa', '{"pt": "Promessa", "en": "Promise"}'::jsonb, 'noivado',
    '{"colors": {"background": "#FAF5F0", "surface": "#FFFFFF", "text": "#3B2F2C", "muted": "#6F5F5A", "primary": "#8C4A5A", "accent": "#D9B8A8"}, "fonts": {"heading": "Playfair Display", "body": "Lato"}, "radius": "md", "buttonStyle": "outline", "ornament": "floral", "texture": "paper", "motion": {"entrance": "rise", "envelope": "envelope"}}'::jsonb, 10),
  ('noivado-moderno', '{"pt": "Moderno", "en": "Modern"}'::jsonb, 'noivado',
    '{"colors": {"background": "#F7F7F5", "surface": "#FFFFFF", "text": "#161616", "muted": "#5E5E5E", "primary": "#2F4B3F", "accent": "#B9A27A"}, "fonts": {"heading": "Bodoni Moda", "body": "Inter"}, "radius": "none", "buttonStyle": "solid", "ornament": "none", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 20),
  ('noivado-campo', '{"pt": "Campo", "en": "Countryside"}'::jsonb, 'noivado',
    '{"colors": {"background": "#F4EFE6", "surface": "#FBF8F2", "text": "#34392C", "muted": "#5F6250", "primary": "#5E6B3C", "accent": "#C8A97E"}, "fonts": {"heading": "Cormorant", "body": "Nunito Sans"}, "radius": "lg", "buttonStyle": "pill", "ornament": "botanical", "texture": "linen", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 30),
  ('batizado-ceu', '{"pt": "Céu", "en": "Sky"}'::jsonb, 'batizado',
    '{"colors": {"background": "#F3F7FA", "surface": "#FFFFFF", "text": "#1F2F3D", "muted": "#526170", "primary": "#2F5D84", "accent": "#A9C6DD"}, "fonts": {"heading": "Libre Baskerville", "body": "Lato"}, "radius": "md", "buttonStyle": "outline", "ornament": "floral", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 10),
  ('batizado-rosa', '{"pt": "Rosa-velho", "en": "Dusty rose"}'::jsonb, 'batizado',
    '{"colors": {"background": "#FCF5F6", "surface": "#FFFFFF", "text": "#3A2A30", "muted": "#6E5A61", "primary": "#9C4F67", "accent": "#E5B9C3"}, "fonts": {"heading": "Playfair Display", "body": "Nunito"}, "radius": "lg", "buttonStyle": "pill", "ornament": "floral", "texture": "paper", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 20),
  ('batizado-classico', '{"pt": "Clássico", "en": "Classic"}'::jsonb, 'batizado',
    '{"colors": {"background": "#FAF7F0", "surface": "#FFFFFF", "text": "#2B2A26", "muted": "#64605A", "primary": "#6B5A2E", "accent": "#CBB78A"}, "fonts": {"heading": "Cormorant Garamond", "body": "Inter"}, "radius": "sm", "buttonStyle": "solid", "ornament": "geometric", "texture": "paper", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 30),
  ('churrasco-brasa', '{"pt": "Brasa", "en": "Embers"}'::jsonb, 'churrasco',
    '{"colors": {"background": "#FFF6EE", "surface": "#FFFFFF", "text": "#2B1D16", "muted": "#6B564B", "primary": "#B4451F", "accent": "#F2A65A"}, "fonts": {"heading": "Fraunces", "body": "DM Sans"}, "radius": "lg", "buttonStyle": "pill", "ornament": "confetti", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 10),
  ('churrasco-quintal', '{"pt": "Quintal", "en": "Backyard"}'::jsonb, 'churrasco',
    '{"colors": {"background": "#F2F5EC", "surface": "#FFFFFF", "text": "#1F2A1C", "muted": "#556051", "primary": "#3F6B2F", "accent": "#E2B84D"}, "fonts": {"heading": "Quicksand", "body": "Nunito"}, "radius": "full", "buttonStyle": "pill", "ornament": "botanical", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 20),
  ('churrasco-verao', '{"pt": "Verão", "en": "Summer"}'::jsonb, 'churrasco',
    '{"colors": {"background": "#FFFBEA", "surface": "#FFFFFF", "text": "#2A2317", "muted": "#675C46", "primary": "#8F5400", "accent": "#2FA4A0"}, "fonts": {"heading": "Space Grotesk", "body": "DM Sans"}, "radius": "md", "buttonStyle": "solid", "ornament": "confetti", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 30),
  ('workshop-atelier', '{"pt": "Atelier", "en": "Atelier"}'::jsonb, 'workshop',
    '{"colors": {"background": "#F7F4EF", "surface": "#FFFFFF", "text": "#1E1C1A", "muted": "#5F5A54", "primary": "#A84A28", "accent": "#E0D3C2"}, "fonts": {"heading": "Fraunces", "body": "Inter"}, "radius": "sm", "buttonStyle": "solid", "ornament": "none", "texture": "paper", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 10),
  ('workshop-claro', '{"pt": "Claro", "en": "Bright"}'::jsonb, 'workshop',
    '{"colors": {"background": "#FFFFFF", "surface": "#F4F6F8", "text": "#111827", "muted": "#4B5563", "primary": "#1D4ED8", "accent": "#93C5FD"}, "fonts": {"heading": "Space Grotesk", "body": "Inter"}, "radius": "md", "buttonStyle": "solid", "ornament": "geometric", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 20),
  ('workshop-oficina', '{"pt": "Oficina", "en": "Workshop"}'::jsonb, 'workshop',
    '{"colors": {"background": "#F3F1EC", "surface": "#FFFFFF", "text": "#24221F", "muted": "#5D5850", "primary": "#2E5E4E", "accent": "#D8C59A"}, "fonts": {"heading": "Jost", "body": "Nunito Sans"}, "radius": "lg", "buttonStyle": "pill", "ornament": "none", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb, 30),
  ('corporativo-executivo', '{"pt": "Executivo", "en": "Executive"}'::jsonb, 'corporativo',
    '{"colors": {"background": "#FFFFFF", "surface": "#F5F6F8", "text": "#0F172A", "muted": "#475569", "primary": "#0F3D6E", "accent": "#94A3B8"}, "fonts": {"heading": "Libre Baskerville", "body": "Inter"}, "radius": "sm", "buttonStyle": "solid", "ornament": "none", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 10),
  ('corporativo-tech', '{"pt": "Tecnologia", "en": "Tech"}'::jsonb, 'corporativo',
    '{"colors": {"background": "#0E1116", "surface": "#171B22", "text": "#EEF1F5", "muted": "#9AA4B2", "primary": "#5EEAD4", "accent": "#3B82F6"}, "fonts": {"heading": "Space Grotesk", "body": "Inter"}, "radius": "md", "buttonStyle": "solid", "ornament": "geometric", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 20),
  ('corporativo-sobrio', '{"pt": "Sóbrio", "en": "Understated"}'::jsonb, 'corporativo',
    '{"colors": {"background": "#F6F5F2", "surface": "#FFFFFF", "text": "#1C1B19", "muted": "#5C5A55", "primary": "#7A2E2E", "accent": "#CFC7B8"}, "fonts": {"heading": "Bodoni Moda", "body": "Lato"}, "radius": "none", "buttonStyle": "outline", "ornament": "none", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb, 30)
) as v (slug, name, type_slug, tokens, sort_order)
on conflict (slug) do nothing;

update public.event_types as t
set default_blocks = v.blocks
from (values
  ('workshop', '[{"type": "hero", "visible": true, "props": {}}, {"type": "text", "visible": true, "props": {}}, {"type": "info", "visible": true, "props": {}}, {"type": "people", "visible": true, "props": {}}, {"type": "schedule", "visible": true, "props": {}}, {"type": "venue", "visible": true, "props": {}}, {"type": "faq", "visible": true, "props": {}}, {"type": "form", "visible": true, "props": {"form_key": "rsvp"}}, {"type": "calendar", "visible": true, "props": {}}, {"type": "contacts", "visible": true, "props": {}}, {"type": "footer", "visible": true, "props": {}}]'::jsonb),
  ('corporativo', '[{"type": "hero", "visible": true, "props": {}}, {"type": "text", "visible": true, "props": {}}, {"type": "schedule", "visible": true, "props": {}}, {"type": "people", "visible": true, "props": {}}, {"type": "venue", "visible": true, "props": {}}, {"type": "faq", "visible": true, "props": {}}, {"type": "form", "visible": true, "props": {"form_key": "rsvp"}}, {"type": "calendar", "visible": true, "props": {}}, {"type": "contacts", "visible": true, "props": {}}, {"type": "footer", "visible": true, "props": {}}]'::jsonb),
  ('batizado', '[{"type": "hero", "visible": true, "props": {}}, {"type": "text", "visible": true, "props": {}}, {"type": "people", "visible": true, "props": {}}, {"type": "schedule", "visible": true, "props": {}}, {"type": "venue", "visible": true, "props": {}}, {"type": "gifts", "visible": true, "props": {}}, {"type": "form", "visible": true, "props": {"form_key": "rsvp"}}, {"type": "calendar", "visible": true, "props": {}}, {"type": "contacts", "visible": true, "props": {}}, {"type": "footer", "visible": true, "props": {}}]'::jsonb),
  ('churrasco', '[{"type": "hero", "visible": true, "props": {}}, {"type": "text", "visible": true, "props": {}}, {"type": "info", "visible": true, "props": {}}, {"type": "venue", "visible": true, "props": {}}, {"type": "form", "visible": true, "props": {"form_key": "rsvp"}}, {"type": "calendar", "visible": true, "props": {}}, {"type": "contacts", "visible": true, "props": {}}, {"type": "footer", "visible": true, "props": {}}]'::jsonb),
  ('casamento', '[{"type": "envelope", "visible": true, "props": {}}, {"type": "hero", "visible": true, "props": {}}, {"type": "countdown", "visible": true, "props": {}}, {"type": "story", "visible": true, "props": {}}, {"type": "people", "visible": true, "props": {}}, {"type": "schedule", "visible": true, "props": {}}, {"type": "venue", "visible": true, "props": {}}, {"type": "dress_code", "visible": true, "props": {}}, {"type": "accommodation", "visible": true, "props": {}}, {"type": "gifts", "visible": true, "props": {}}, {"type": "gallery", "visible": true, "props": {}}, {"type": "faq", "visible": true, "props": {}}, {"type": "form", "visible": true, "props": {"form_key": "rsvp"}}, {"type": "calendar", "visible": true, "props": {}}, {"type": "contacts", "visible": true, "props": {}}, {"type": "footer", "visible": true, "props": {}}]'::jsonb)
) as v (slug, blocks)
where t.slug = v.slug;
