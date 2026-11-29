-- ─────────────────────────────────────────────────────────────────────────────
-- Fase 2: convites de DEMONSTRAÇÃO (dados fictícios), publicados também em
-- produção para o site de marketing e para validar os temas:
--   demo-casamento  (+ -romantico, -minimal, -boho)   — Casamento, PT + EN
--   demo-aniversario (+ -noturno, -pastel)             — Aniversário, PT
-- Pessoas, moradas, IBAN e telefones são inventados. Ilustrações próprias em
-- public/demo/. Idempotente: não mexe em convites que já existam com estes slugs.
-- ─────────────────────────────────────────────────────────────────────────────

-- Casamento ───────────────────────────────────────────────────────────────────
insert into public.events (
  slug, title, event_type_id, theme_id, status, package_id, locales, default_locale,
  starts_at, ends_at, rsvp_deadline, details, blocks
)
select
  v.slug,
  v.title,
  (select id from public.event_types where slug = 'casamento'),
  (select id from public.themes where slug = v.theme),
  'published',
  (select id from public.packages where slug = 'premium'),
  array['pt', 'en'],
  'pt',
  '2027-09-18 16:00+01',
  '2027-09-19 02:00+01',
  '2027-08-15 23:59+01',
  $json${
    "partner_1_name": "Inês",
    "partner_2_name": "Duarte",
    "date": "2027-09-18T16:00:00+01:00",
    "ceremony": {
      "name": "Capela de Santa Luzia",
      "address": "Largo da Capela, Sintra",
      "lat": 38.7983,
      "lng": -9.3889
    },
    "ceremony_time": "16:00",
    "reception": {
      "name": "Quinta dos Loureiros",
      "address": "Estrada da Serra, Colares",
      "lat": 38.8051,
      "lng": -9.4405
    },
    "reception_time": "18:30",
    "story": {
      "pt": "Conhecemo-nos numa tarde de chuva, a disputar o último guarda-chuva de uma livraria em Lisboa. Ninguém ganhou: dividimo-lo até ao Chiado e nunca mais deixámos de partilhar caminho.\n\nDez anos, três mudanças de casa e um cão chamado Bolacha depois, decidimos que está na hora de lacrar o compromisso. Queremos muito que estejam connosco.",
      "en": "We met on a rainy afternoon, fighting over the last umbrella in a Lisbon bookshop. Nobody won: we shared it all the way to Chiado and have been sharing the road ever since.\n\nTen years, three house moves and a dog called Bolacha later, we have decided it is time to seal the deal. We would love you to be there."
    },
    "godparents": [{ "name": "Rita Figueiredo" }, { "name": "Tomás Amaral" }],
    "dress_code": {
      "pt": "Formal de verão. A quinta tem relva: os saltos finos podem ficar em casa.",
      "en": "Summer formal. The reception is on a lawn, so you may want to leave the stilettos at home."
    },
    "accommodation": [
      {
        "name": "Casa da Vila (fictícia)",
        "url": "https://example.com/casa-da-vila",
        "notes": { "pt": "A 5 minutos da capela. Código LACRADO para 10% de desconto.", "en": "5 minutes from the chapel. Code LACRADO for 10% off." }
      },
      {
        "name": "Hotel Serra Azul (fictício)",
        "url": "https://example.com/serra-azul",
        "notes": { "pt": "Com transporte para a quinta às 18h00.", "en": "With a shuttle to the reception at 6 pm." }
      }
    ],
    "gifts_message": {
      "pt": "A vossa presença é o melhor presente. Se mesmo assim quiserem contribuir para a nossa lua de mel, deixamos aqui os dados.",
      "en": "Your presence is the best gift. If you would still like to contribute to our honeymoon, here are the details."
    },
    "gifts_iban": "PT50 0000 0000 0000 0000 0000 0",
    "gifts_mbway": "+351 910 000 000",
    "schedule": [
      { "time": "16:00", "title": { "pt": "Cerimónia", "en": "Ceremony" }, "description": { "pt": "Capela de Santa Luzia", "en": "Santa Luzia Chapel" } },
      { "time": "17:30", "title": { "pt": "Autocarro para a quinta", "en": "Shuttle to the reception" }, "description": { "pt": "Saída do largo da capela", "en": "Leaves from the chapel square" } },
      { "time": "18:30", "title": { "pt": "Copo-d'água", "en": "Reception" }, "description": { "pt": "Quinta dos Loureiros", "en": "Quinta dos Loureiros" } },
      { "time": "22:00", "title": { "pt": "Bolo e baile", "en": "Cake and dancing" }, "description": { "pt": "Até os pés aguentarem", "en": "Until our feet give up" } }
    ],
    "faq": [
      { "question": { "pt": "Posso levar crianças?", "en": "Can I bring children?" }, "answer": { "pt": "Claro! Haverá uma zona com atividades e babysitting.", "en": "Of course! There will be a kids' area with activities and babysitting." } },
      { "question": { "pt": "Há estacionamento?", "en": "Is there parking?" }, "answer": { "pt": "Sim, na capela e na quinta. Mas recomendamos o autocarro.", "en": "Yes, at the chapel and at the venue. We do recommend the shuttle, though." } },
      { "question": { "pt": "Até quando devo confirmar?", "en": "When should I reply by?" }, "answer": { "pt": "Até 15 de agosto, para fecharmos as contas com o catering.", "en": "By 15 August, so we can confirm numbers with the caterer." } }
    ],
    "contacts": [
      { "name": "Inês", "phone": "+351 910 000 001" },
      { "name": "Duarte", "phone": "+351 910 000 002" }
    ]
  }$json$::jsonb,
  $json$[
    { "id": "abertura", "type": "envelope", "visible": true, "props": {} },
    { "id": "capa", "type": "hero", "visible": true, "props": { "kicker": { "pt": "Vamos casar", "en": "We're getting married" } } },
    { "id": "contagem", "type": "countdown", "visible": true, "props": {} },
    { "id": "historia", "type": "story", "visible": true, "props": {} },
    { "id": "programa", "type": "schedule", "visible": true, "props": {} },
    { "id": "locais", "type": "venue", "visible": true, "props": {} },
    { "id": "dress-code", "type": "dress_code", "visible": true, "props": {} },
    { "id": "alojamento", "type": "accommodation", "visible": true, "props": {} },
    { "id": "presentes", "type": "gifts", "visible": true, "props": {} },
    { "id": "galeria", "type": "gallery", "visible": true, "props": { "images": [
      { "src": "/demo/sintra.svg", "alt": { "pt": "Ilustração da serra de Sintra ao entardecer", "en": "Illustration of the Sintra hills at dusk" } },
      { "src": "/demo/guarda-chuva.svg", "alt": { "pt": "Ilustração de um guarda-chuva partilhado à chuva", "en": "Illustration of a shared umbrella in the rain" } },
      { "src": "/demo/bolacha.svg", "alt": { "pt": "Ilustração do cão Bolacha", "en": "Illustration of Bolacha the dog" } }
    ] } },
    { "id": "perguntas", "type": "faq", "visible": true, "props": {} },
    { "id": "rsvp", "type": "form", "visible": true, "props": { "form_key": "rsvp" } },
    { "id": "calendario", "type": "calendar", "visible": true, "props": {} },
    { "id": "contactos", "type": "contacts", "visible": true, "props": {} },
    { "id": "rodape", "type": "footer", "visible": true, "props": { "text": { "pt": "Com amor, Inês & Duarte", "en": "With love, Inês & Duarte" } } }
  ]$json$::jsonb
from (values
  ('demo-casamento', 'Demo · Casamento (Lacrado clássico)', 'lacrado-classico'),
  ('demo-casamento-romantico', 'Demo · Casamento (Romântico)', 'casamento-romantico'),
  ('demo-casamento-minimal', 'Demo · Casamento (Moderno minimal)', 'casamento-minimal'),
  ('demo-casamento-boho', 'Demo · Casamento (Boho natural)', 'casamento-boho')
) as v (slug, title, theme)
on conflict (slug) do nothing;

-- Aniversário ─────────────────────────────────────────────────────────────────
insert into public.events (
  slug, title, event_type_id, theme_id, status, package_id, locales, default_locale,
  starts_at, ends_at, rsvp_deadline, details, blocks
)
select
  v.slug,
  v.title,
  (select id from public.event_types where slug = 'aniversario'),
  (select id from public.themes where slug = v.theme),
  'published',
  (select id from public.packages where slug = 'essencial'),
  array['pt'],
  'pt',
  '2027-05-22 20:00+01',
  '2027-05-23 02:00+01',
  '2027-05-12 23:59+01',
  $json${
    "celebrant_name": "Marta",
    "age": 40,
    "date": "2027-05-22T20:00:00+01:00",
    "venue": {
      "name": "Armazém 7",
      "address": "Rua do Cais, 7, Porto",
      "lat": 41.1408,
      "lng": -8.6131
    },
    "intro": "Quarenta anos merecem mais do que velas: merecem os amigos todos na mesma sala, boa música e um bolo à altura. Venham celebrar comigo!",
    "dress_code": "Traz a tua cor preferida. Brilhos são bem-vindos.",
    "gifts_message": "O melhor presente é a tua presença. Se quiseres mesmo trazer alguma coisa, estou a juntar para uma viagem aos Açores.",
    "gifts_mbway": "+351 920 000 000",
    "schedule": [
      { "time": "20:00", "title": "Jantar volante", "description": "Petiscos para todos os gostos" },
      { "time": "22:00", "title": "Bolo e brinde", "description": "" },
      { "time": "22:30", "title": "Pista de dança", "description": "DJ até às 2h" }
    ],
    "contacts": [{ "name": "Marta", "phone": "+351 920 000 001" }]
  }$json$::jsonb,
  $json$[
    { "id": "capa", "type": "hero", "visible": true, "props": { "kicker": { "pt": "Festa de anos" } } },
    { "id": "contagem", "type": "countdown", "visible": true, "props": {} },
    { "id": "convite", "type": "text", "visible": true, "props": {} },
    { "id": "programa", "type": "schedule", "visible": true, "props": {} },
    { "id": "local", "type": "venue", "visible": true, "props": {} },
    { "id": "dress-code", "type": "dress_code", "visible": true, "props": {} },
    { "id": "presentes", "type": "gifts", "visible": true, "props": {} },
    { "id": "rsvp", "type": "form", "visible": true, "props": { "form_key": "rsvp" } },
    { "id": "calendario", "type": "calendar", "visible": true, "props": {} },
    { "id": "contactos", "type": "contacts", "visible": true, "props": {} },
    { "id": "rodape", "type": "footer", "visible": true, "props": {} }
  ]$json$::jsonb
from (values
  ('demo-aniversario', 'Demo · Aniversário (Festivo)', 'aniversario-festivo'),
  ('demo-aniversario-noturno', 'Demo · Aniversário (Elegante noturno)', 'aniversario-noturno'),
  ('demo-aniversario-pastel', 'Demo · Aniversário (Pastel suave)', 'aniversario-pastel')
) as v (slug, title, theme)
on conflict (slug) do nothing;

-- Formulários RSVP: copiados do tipo de evento (como o Studio fará).
insert into public.event_forms (event_id, key, kind, title, schema)
select e.id, 'rsvp', t.default_form_kind,
  case when t.slug = 'casamento'
    then '{"pt": "Confirme a sua presença", "en": "Will you join us?"}'::jsonb
    else '{"pt": "Vens?"}'::jsonb
  end,
  t.default_rsvp_schema
from public.events e
join public.event_types t on t.id = e.event_type_id
where e.slug in (
  'demo-casamento', 'demo-casamento-romantico', 'demo-casamento-minimal', 'demo-casamento-boho',
  'demo-aniversario', 'demo-aniversario-noturno', 'demo-aniversario-pastel'
)
on conflict (event_id, key) do nothing;
