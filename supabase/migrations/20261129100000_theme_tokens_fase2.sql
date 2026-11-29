-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 2: tokens finais dos temas de Casamento, Aniversário e do tema universal.
-- Migration de DADOS e idempotente (update por slug). A migration do catálogo
-- (*_seed_catalog.sql) já foi aplicada e não se edita.
--
-- Contraste (WCAG) verificado em tests/unit/theme-catalog.test.ts:
--   text e muted ≥ 4,5:1 sobre background e surface; primary ≥ 4,5:1 sobre o
--   background; texto do botão (branco ou escuro, o melhor) ≥ 4,5:1 sobre primary.
--   `accent` é só decorativo (ornamentos, linhas) e nunca é usado em texto.
-- `lacrado-classico` segue a direção de marca A · Lacre (docs/brand/).
-- ─────────────────────────────────────────────────────────────────────────────

update public.themes as t
set name = v.name, tokens = v.tokens
from (values
  ('lacrado-classico',
    '{"pt": "Lacrado clássico", "en": "Lacrado classic"}'::jsonb,
    '{"colors": {"background": "#F6F0E4", "surface": "#FFFCF6", "text": "#23201D", "muted": "#6A6058", "primary": "#8E1F2F", "accent": "#C9A76B"}, "fonts": {"heading": "Cormorant Garamond", "body": "Inter"}, "radius": "md", "buttonStyle": "pill", "ornament": "seal", "texture": "paper", "motion": {"entrance": "rise", "envelope": "seal"}}'::jsonb),
  ('casamento-romantico',
    '{"pt": "Romântico", "en": "Romantic"}'::jsonb,
    '{"colors": {"background": "#FBF6F2", "surface": "#FFFFFF", "text": "#3A2E2A", "muted": "#6E5F59", "primary": "#9A4F52", "accent": "#D8B4A0"}, "fonts": {"heading": "Playfair Display", "body": "Lato"}, "radius": "md", "buttonStyle": "outline", "ornament": "floral", "texture": "paper", "motion": {"entrance": "rise", "envelope": "envelope"}}'::jsonb),
  ('casamento-minimal',
    '{"pt": "Moderno minimal", "en": "Modern minimal"}'::jsonb,
    '{"colors": {"background": "#FFFFFF", "surface": "#F5F5F4", "text": "#111111", "muted": "#5F5F5F", "primary": "#111111", "accent": "#B08D4A"}, "fonts": {"heading": "Bodoni Moda", "body": "Inter"}, "radius": "none", "buttonStyle": "solid", "ornament": "none", "texture": "none", "motion": {"entrance": "fade", "envelope": "none"}}'::jsonb),
  ('casamento-boho',
    '{"pt": "Boho natural", "en": "Boho natural"}'::jsonb,
    '{"colors": {"background": "#F3EEE4", "surface": "#FAF7F1", "text": "#3D3A2F", "muted": "#6A6353", "primary": "#56633F", "accent": "#C9A27E"}, "fonts": {"heading": "Cormorant", "body": "Nunito Sans"}, "radius": "lg", "buttonStyle": "pill", "ornament": "botanical", "texture": "linen", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb),
  ('aniversario-festivo',
    '{"pt": "Festivo", "en": "Festive"}'::jsonb,
    '{"colors": {"background": "#FFF8EC", "surface": "#FFFFFF", "text": "#2A2140", "muted": "#625A75", "primary": "#C2410C", "accent": "#29A19C"}, "fonts": {"heading": "Fraunces", "body": "DM Sans"}, "radius": "lg", "buttonStyle": "pill", "ornament": "confetti", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb),
  ('aniversario-noturno',
    '{"pt": "Elegante noturno", "en": "Elegant night"}'::jsonb,
    '{"colors": {"background": "#14131A", "surface": "#1F1D27", "text": "#F3EFE6", "muted": "#A8A2B3", "primary": "#D4AF6A", "accent": "#8C6FD1"}, "fonts": {"heading": "Italiana", "body": "Jost"}, "radius": "sm", "buttonStyle": "outline", "ornament": "geometric", "texture": "grain", "motion": {"entrance": "fade", "envelope": "seal"}}'::jsonb),
  ('aniversario-pastel',
    '{"pt": "Pastel suave", "en": "Soft pastel"}'::jsonb,
    '{"colors": {"background": "#FDF7FB", "surface": "#FFFFFF", "text": "#3B3346", "muted": "#6E6680", "primary": "#8E5BA6", "accent": "#8FC7C1"}, "fonts": {"heading": "Quicksand", "body": "Nunito"}, "radius": "full", "buttonStyle": "pill", "ornament": "none", "texture": "none", "motion": {"entrance": "rise", "envelope": "none"}}'::jsonb)
) as v (slug, name, tokens)
where t.slug = v.slug;
