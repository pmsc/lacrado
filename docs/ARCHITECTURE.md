# Arquitetura — decisões

Registo das decisões técnicas e do porquê. Atualizado em cada fase.

## Fase 0 — Fundação

### Next.js 16, `proxy.ts` e Cache Components

- **Next.js 16.4** (a última estável à data), App Router, Turbopack.
- No Next.js 16 o ficheiro `middleware.ts` foi **renomeado para `proxy.ts`** e corre em
  Node.js. Onde a especificação fala em "middleware", é `src/proxy.ts`.
- **Cache Components** (`cacheComponents: true`) está ativo, como no template oficial do
  Next 16.4. Cada rota tem uma "static shell" pré-renderizada e as partes dinâmicas chegam
  por streaming dentro de `<Suspense>`. É o que vai permitir convites quase estáticos (e
  rápidos no telemóvel) com o RSVP dinâmico.
  - Consequência prática: ler `cookies()`, `headers()`, `params` dinâmicos ou fazer
    `fetch` sem cache **tem de estar dentro de um `<Suspense>`**, senão o build falha.
  - A root layout dos convites tem um parâmetro dinâmico (`[slug]`), por isso exige
    `generateStaticParams` com pelo menos um valor. Na Fase 2 passa a devolver os slugs
    das demos/convites publicados; os outros são gerados na primeira visita.

### Várias root layouts

Não há `app/layout.tsx`. Cada superfície tem a sua root layout (route groups):

| Grupo         | Caminho interno    | Porquê                                          |
| ------------- | ------------------ | ----------------------------------------------- |
| `(marketing)` | `/[locale]`        | `<html lang>` por língua, CSS da app (shadcn)   |
| `(sites)`     | `/sites/[slug]`    | CSS próprio e leve, `noindex`, língua do evento |
| `(studio)`    | `/studio` (Fase 1) | backoffice; CSS da app                          |

Assim um convite **não carrega o CSS nem as fontes do backoffice** (importante para
Lighthouse ≥ 90 no telemóvel). Navegar entre root layouts faz um reload completo, o que é
aceitável porque são superfícies diferentes. O 404 de rotas inexistentes vive em
`app/global-not-found.tsx` (flag `experimental.globalNotFound`).

### Resolução de host

`src/lib/hosts.ts` (`resolveRequest`) é uma função pura, coberta por testes unitários, que o
`proxy.ts` usa para decidir o que servir:

| Host / caminho                                        | Resultado                                      |
| ----------------------------------------------------- | ---------------------------------------------- |
| `rsvpstudio.app`, `www.`, `*.vercel.app`, `localhost` | site principal (marketing, `/studio`, `/auth`) |
| … + `/c/<slug>/…`                                     | rewrite para `/sites/<slug>/…`                 |
| `<slug>.rsvpstudio.app`, `<slug>.localhost:3000`      | rewrite para `/sites/<slug>/…`                 |
| subdomínio reservado/inválido/multinível              | 404                                            |
| `/sites/…` pedido diretamente                         | 404                                            |
| `/api/*`, `/auth/confirm`, `/auth/signout`            | servidos em qualquer host                      |
| outro host                                            | domínio personalizado (Fase 6; por agora 404)  |

- **Fallback `/c/<slug>`**: os URLs `*.vercel.app` (previews e produção antes de haver
  domínio) não suportam subdomínios wildcard. O fallback por caminho garante que tudo
  funciona sem domínio, e continua útil nos previews. O proxy passa ao convite o header
  interno `x-lacrado-base-path` (`''` ou `/c/<slug>`) para os links internos ficarem certos.
- **Slugs reservados** em `src/lib/reserved-slugs.ts`; a Fase 1 espelha a lista na BD
  (`is_reserved_slug()`), com um teste que garante que as duas estão iguais.
- **Sessão Supabase só onde é precisa**: o proxy só renova a sessão em `/studio`, `/auth`
  e `/admin` dos convites, e só se houver cookie de sessão. Convidados anónimos não pagam
  nenhum pedido extra ao Supabase.
- O proxy **não é a barreira de segurança**: cada página, Server Action e Route Handler
  protegido volta a verificar a sessão e as permissões no servidor (Fase 1).

### i18n (next-intl)

- Marketing e admin do cliente: `pt` (por defeito, sem prefixo) e `en` (`/en`).
  `localeDetection: false` — o mercado é Portugal e cada URL devolve sempre o mesmo HTML
  (melhor cache, SEO previsível). A troca de língua é explícita (link).
- Cada root layout chama `setRequestLocale(...)`: o `getRequestConfig` não lê headers, e as
  páginas podem ser pré-renderizadas.
- As chaves das mensagens são tipadas (`src/global.d.ts`), e um teste garante que `pt.json`
  e `en.json` têm exatamente as mesmas chaves.
- Convites: as línguas vêm do evento (`events.locales`); o mecanismo de escolha entra na
  Fase 2.

### Variáveis de ambiente

- `src/lib/env/client.ts` (públicas, validadas no import) e `src/lib/env/server.ts`
  (secretas, validadas de forma preguiçosa, módulo `server-only`).
- Os nomes seguem a especificação. `NEXT_PUBLIC_SUPABASE_ANON_KEY` aceita a chave nova
  _publishable_ (`sb_publishable_…`) ou a _anon_ legada; `SUPABASE_SERVICE_ROLE_KEY` aceita a
  _secret_ (`sb_secret_…`) ou a _service_role_ legada.

### Clientes Supabase (`src/lib/supabase/`)

| Ficheiro    | Onde se usa                                       | RLS                              |
| ----------- | ------------------------------------------------- | -------------------------------- |
| `server.ts` | Server Components, Server Actions, Route Handlers | aplica-se (sessão do utilizador) |
| `client.ts` | Client Components                                 | aplica-se                        |
| `proxy.ts`  | `src/proxy.ts` (renovação da sessão)              | —                                |
| `admin.ts`  | código de servidor muito delimitado               | **ignorado** (service role)      |

### shadcn/ui

O registo do shadcn não estava acessível no ambiente onde a Fase 0 foi feita, por isso os
componentes base (button, card, input, label) e o tema foram adicionados à mão. O
`components.json` é compatível, e `pnpm dlx shadcn@latest add <componente>` funciona
normalmente num ambiente com acesso.

### Ambientes

- **Um único projeto Supabase** (produção), por decisão do dono do projeto.
- Desenvolvimento e CI usam um Supabase **local e efémero** (Supabase CLI + Docker, a partir
  da Fase 1), com `seed.sql`. Os testes nunca tocam na produção.
- Os previews da Vercel usam a BD de produção. Um PR com migrations novas só altera a BD
  depois do merge (Fase 1: GitHub Action `supabase db push` na `main`), por isso o preview
  desse PR pode falhar até lá — é esperado.
- Se no futuro fizer falta um projeto de staging, basta criá-lo e mudar as variáveis de
  _Preview_ na Vercel; o código não muda.

## Fase 1 — Dados, auth e permissões

### Modelo de dados (`supabase/migrations/`)

| Tabela                 | Para quê                                                                        |
| ---------------------- | ------------------------------------------------------------------------------- |
| `profiles`             | 1:1 com `auth.users`; papel global `owner` \| `client`                          |
| `packages`             | pacotes (preço `NULL` = por definir), `features` JSONB, meses online, revisões  |
| `event_types`          | presets: `field_schema`, `default_blocks`, `default_rsvp_schema`                |
| `themes`               | design tokens (`tokens` JSONB); `event_type_id` NULL = universal                |
| `events`               | convite: `details` + `blocks`, tema + `theme_overrides`, estado, línguas, datas |
| `event_members`        | quem gere o convite do lado do cliente (`host` ou `viewer`)                     |
| `event_forms`          | formulários do convite (RSVP, inscrição…), cada um com o seu `schema`           |
| `submissions`          | respostas; soft delete; colunas `attending`/`party_size` para estatísticas      |
| `submission_tokens`    | hash dos links "editar a minha resposta" (só service role)                      |
| `event_internal`       | só owner: notas, preço acordado, hash da password da página                     |
| `event_revisions`      | só owner: rondas de revisão usadas                                              |
| `event_domains`        | domínios personalizados (estado técnico, visível ao cliente)                    |
| `domain_registrations` | só owner: registrar, datas de renovação, custo e preço cobrado                  |
| `leads`                | pedidos do site de marketing (só owner)                                         |
| `page_views`           | visitas agregadas por dia, sem dados pessoais                                   |

Diferenças em relação à proposta da especificação, e porquê:

- **`events.details` + `events.blocks`** em vez de `content` + `blocks`: os dados do evento
  (nomes, datas, locais) validam-se pelo `field_schema` do tipo e os blocos são instâncias
  `{ id, type, visible, props }`. Assim não há duas listas a dessincronizar, e o mesmo
  bloco pode aparecer duas vezes (ex.: dois textos livres).
- **`event_forms`** em vez de `events.rsvp_schema`: o pacote Exclusivo tem vários
  formulários, e os workshops precisam de vagas e prazo por formulário. `submissions.form_id`
  é uma FK composta `(form_id, event_id)`, por isso uma resposta nunca aponta para o
  formulário de outro convite.
- **Os tipos de evento são moldes:** ao criar um convite, os defaults são copiados. Editar um
  tipo depois não altera convites publicados.
- **Dados comerciais/internos em tabelas próprias** (`event_internal`, `event_revisions`,
  `domain_registrations`): o RLS filtra linhas, não colunas. Separar é a forma simples de o
  cliente nunca ver custos, notas ou o hash da password.
- **Retenção RGPD:** `online_until` e `data_retention_until` são calculados por trigger a
  partir da data do evento e de `packages.online_months` (Essencial 3, Premium 12, Exclusivo
  24 meses). O job que anonimiza os dados chega mais tarde. A regra e as colunas já existem.

### Segurança (RLS)

- RLS ativo em **todas** as tabelas (há um teste pgTAP que falha se aparecer uma sem RLS).
- `anon` (a chave pública que vai no browser) **não tem privilégios** sobre nenhuma tabela
  com dados de convites. Só lê o catálogo ativo (pacotes, tipos, temas públicos).
- Helpers `SECURITY DEFINER` com `search_path = ''`: `is_owner()`, `is_event_member()`,
  `is_event_host()`. São usados nas policies com `(select …)` para serem avaliados uma vez
  por query.

| Tabela                                                               | owner | client (membro do convite)                                  | anon             |
| -------------------------------------------------------------------- | ----- | ----------------------------------------------------------- | ---------------- |
| `profiles`                                                           | tudo  | lê/edita o próprio (nome, língua; **nunca o papel**)        | —                |
| `packages`, `event_types`, `themes`                                  | tudo  | lê os ativos                                                | lê os ativos     |
| `events`, `event_forms`, `event_members`, `event_domains`            | tudo  | lê os seus convites                                         | —                |
| `submissions`                                                        | tudo  | lê; `host` insere (origem `admin`), edita e faz soft delete | —                |
| `page_views`                                                         | tudo  | lê os seus                                                  | —                |
| `event_internal`, `event_revisions`, `domain_registrations`, `leads` | tudo  | —                                                           | —                |
| `submission_tokens`                                                  | —     | —                                                           | — (service role) |

- **O RLS trata de _quem_; as features tratam de _o quê_.** Os limites de pacote (ex.: editar
  respostas só no Premium) aplicam-se na app com `getEventFeatures()`, não no RLS.
- **Papéis:** o trigger `handle_new_user` cria todos os perfis como `client`. `role` não tem
  privilégio de UPDATE para `authenticated`, e um trigger reforça isto, por isso nem o owner o
  muda pela API. Promoções fazem-se com a service role (`pnpm owner:promote`).
- **API pública dos convites:** `get_public_event(slug, password?)` e `track_view(slug)` são
  executáveis **só pela service role**, ou seja, pelo servidor Next.js. Devolvem só os
  campos públicos de convites `published`/`closed`. Um convite com password devolve apenas
  `{ locked: true }` até a password certa (bcrypt) ser enviada. Não dar estas funções ao
  `anon` impede ataques de força bruta à password fora do rate limit da aplicação.
- **Storage:** os buckets `event-media` e `theme-assets` são públicos (URLs estáveis, CDN,
  `next/image`). Só o owner carrega, altera ou apaga ficheiros.

### Autenticação

- **Sem passwords e sem sign-up público.** O utilizador indica o email e recebe um email
  (template PT-PT em `supabase/templates/`) com um **código de 6 dígitos** e um **link
  mágico**:
  - **Código:** verificado por Server Action (`verifyOtp`). Funciona em qualquer host,
    incluindo domínios próprios, sem configurar redirects no Supabase.
  - **Link:** aponta para `<host onde se pediu o acesso>/auth/confirm?token_hash=…`. O destino
    fica num cookie `httpOnly` curto. Exige o host na lista de _Redirect URLs_ do Supabase.
- **Sem SMTP próprio** (até à Fase 3) o Supabase usa o seu template por defeito, em inglês e
  só com `{{ .ConfirmationURL }}`. Esse link passa pelo `/auth/v1/verify` do Supabase e volta a
  `/auth/confirm?code=…` (fluxo PKCE, o _code verifier_ fica num cookie no mesmo browser), que
  `/auth/confirm` troca pela sessão com `exchangeCodeForSession`. Com os templates próprios
  o link traz `token_hash` (verificado com `verifyOtp`) e o email traz também o código de 6
  dígitos. Os dois formatos foram testados contra o Supabase local.
- Os pedidos nunca revelam se um email tem conta: a resposta é sempre "se este email tiver
  acesso, recebeu um código".
- **Cookies por host:** o login no admin de `ana.rsvpstudio.app` vale para esse host, e o do
  Studio para `rsvpstudio.app`. Nada é partilhado entre convites.
- **Duas camadas de verificação:**
  1. o `proxy.ts` renova a sessão e devolve logo `307` → login (sem sessão) ou `403` (sem
     permissão), com o status HTTP certo;
  2. as páginas voltam a verificar com `requireOwner()` / `requireEventMember()`
     (`src/lib/auth/guards.ts`), dentro de `<Suspense>` por causa do Cache Components.
     Por fim, o RLS protege os dados mesmo que alguma destas falhe.
- Um convite inexistente e um convite alheio dão a mesma resposta (403), para não revelar que
  slugs existem.

### Formatos JSON (`src/features/`)

- `forms/schema.ts`: `FieldSchema` (`{ version: 1, fields: Field[] }`) com os 17 tipos de
  campo da especificação, mais `showIf` (campo condicional) e `fields` (subcampos de um
  `repeater`).
- `forms/to-zod.ts`: `fieldSchemaToZod()` converte o JSON num validador Zod em runtime.
  Valores vazios contam como "não preenchido", `required` só se aplica a campos visíveis, e
  campos escondidos ou desconhecidos são descartados.
- `blocks/schema.ts`: `BlockTemplate` (presets) e `BlockInstance` (com `id`), com os 16 tipos
  de bloco.
- `themes/schema.ts`: `ThemeTokens`, sobreposições por convite e `resolveThemeTokens()`.
- `src/lib/features.ts`: `getEventFeatures(pacote, extras)` com defaults, tolerante a JSON
  antigo ou inválido.
- Nas respostas, as chaves `attending` e `party_size` alimentam as colunas normalizadas de
  `submissions`, usadas nas estatísticas do admin.

### Testes

| Camada           | Onde                     | O quê                                                                  |
| ---------------- | ------------------------ | ---------------------------------------------------------------------- |
| SQL (pgTAP)      | `supabase/tests/`        | matriz RLS completa, papéis, anon, API pública, slugs, retenção        |
| Integração       | `tests/integration/`     | o mesmo com sessões reais (JWT) via supabase-js; catálogo vs. Zod      |
| Unitários        | `tests/unit/`            | `fieldSchemaToZod`, features, temas, caminhos de login, slugs SQL = TS |
| e2e (Playwright) | `tests/e2e/auth.spec.ts` | login por código e por link (Mailpit), redirects, 403 entre clientes   |

### Deploy da base de dados

- O CI usa um Supabase local efémero (Docker). Nunca toca na produção.
- `db-deploy.yml` corre `supabase db push --remote` na `main` quando há migrations novas.
  O seed de teste nunca é aplicado em produção.
- Nota sobre o único projeto Supabase: os previews da Vercel de um PR com migrations novas
  só funcionam por completo depois do merge (o schema de produção só muda nesse momento).

## Fase 2 — Motor de convites

### Marca

Direção visual **A · Lacre** (papel creme, vermelho-lacre, Cormorant Garamond + Inter), escolhida
entre três propostas guardadas em `docs/brand/`. Aplicada ao backoffice (`globals.css`,
`lib/brand-fonts.ts`), ao selo/logótipo (`components/brand/seal.tsx`) e ao tema `lacrado-classico`.

### Rotas e cache

- O proxy reescreve `slug.rsvpstudio.app/<rest>` e `/c/<slug>/<rest>` para
  `/sites/<slug>/<língua>/<rest>`; sem língua no caminho usa-se `pt` (`/en` para inglês).
  O admin fica em `/sites/<slug>/admin`. A root layout dos convites está em `[slug]/[lang]`,
  para o `<html lang>` corresponder à língua.
- A página lê o convite com `getPublicEvent(slug)` (`features/events/public.ts`):
  RPC `get_public_event` com a service role, dentro de `'use cache'` com `cacheTag('event:<slug>')`
  (`cacheLife('hours')`; um slug inexistente só fica em cache uns minutos). O Studio (Fase 4)
  invalida com `updateTag(eventCacheTag(slug))`. Depois da primeira visita a página fica estática.
- Convites com password: a RPC devolve só `{ locked: true }` à versão em cache. A password é
  validada por uma Server Action (com rate limit) e guardada **encriptada** (AES-256-GCM, chave
  `SITE_COOKIE_SECRET` ou derivada da chave secreta) num cookie httpOnly; em cada visita o
  servidor volta a chamar a RPC com a password (fora da cache). Mudar a password invalida os
  acessos antigos. Nada do conteúdo protegido entra em cache partilhada.
- `X-Robots-Tag: noindex` em todas as respostas dos convites (proxy) e `robots` noindex no HTML.

### Blocos (`src/features/blocks/`)

- `schema.ts`: os 16 tipos e o formato das instâncias `{ id, type, visible, props }`.
- `props.ts`: schema Zod do conteúdo de cada bloco + campos do editor (formato FieldSchema).
  As props são todas opcionais: por omissão os blocos leem `events.details` (dados do tipo
  de evento); as props sobrepõem títulos/textos ou dão conteúdo a blocos sem campo próprio.
- `registry.tsx` junta schema, campos e componente; `renderer.tsx` desenha os blocos por ordem,
  salta os escondidos e os inválidos (com aviso no log) sem derrubar a página.
- Textos podem ser simples ou traduzidos (`{ pt, en }`) — `resolveText` escolhe a língua.
- `form` mostra o cartão do formulário e o prazo; os campos e o envio chegam na Fase 3.

### Temas (`src/features/themes/`)

- `css.ts`: tokens → CSS variables (`--c-*`, `--theme-*`) no elemento `.invite`; a cor do texto
  dos botões é calculada (`readableOn`). `src/styles/invite.css` usa só estas variáveis.
- `fonts.ts`: as 13 fontes do catálogo via `next/font/google` (alojadas no site, `preload: false`);
  só as do tema do convite ficam ativas, por isso o browser só descarrega essas.
- Contraste AA dos temas do catálogo verificado num teste (`tests/unit/theme-catalog.test.ts`).
- Animações: abertura (selo/envelope) uma vez por sessão e entrada das secções ao fazer scroll;
  desligadas com `prefers-reduced-motion`; sem JavaScript o convite aparece completo.

### Extras

- `.ics` em `/api/ics/<slug>?lang=` e link do Google Calendar (`lib/calendar/ics.ts`).
- Google Maps / Waze e mapa do OpenStreetMap só depois de um clique (sem chave, sem pedidos a
  terceiros antes disso) — `lib/maps.ts`.
- Imagem de partilha em `/api/og/<slug>` (`next/og`), com os nomes, a data e as cores do tema;
  convites com password mostram uma imagem genérica.
- "Evento terminado" (depois do fim, ou 12 h depois do início) e "RSVP fechado" (depois do
  prazo ou com o convite em `closed`) são calculados no browser, para a página ficar em cache.

### Demos e qualidade

- Migration de dados `*_demo_events.sql`: 7 convites fictícios (um por tema), também em produção.
- `pnpm lighthouse` (e no CI) exige ≥ 90 em telemóvel nas categorias desempenho,
  acessibilidade, boas práticas e SEO (sem a auditoria de indexação: os convites são noindex).
- e2e em `tests/e2e/invites.spec.ts`: abertura, blocos, línguas, subdomínio, password, .ics, OG, 404.

## Fase 3 — Formulários e admin do cliente

### Respostas públicas

- O convidado nunca escreve diretamente na BD. A Server Action `submitResponse`
  (`features/forms/actions.ts`):
  1. passa o anti-spam (`lib/anti-spam.ts`);
  2. valida os dados com o schema do formulário (`fieldSchemaToZod`, campos `showIf` escondidos descartados);
  3. exige o consentimento RGPD;
  4. chama a RPC `submit_form` com a service role.
- `submit_form` (migration `*_public_forms.sql`) confirma de forma atómica:
  - convite publicado (e password, se tiver) e formulário ativo;
  - janela `opens_at`/`closes_at` (ou o prazo do convite);
  - vagas (`capacity`), com `select … for update` na linha do formulário.
    Grava `attending`/`party_size` normalizados (`normalizeRsvp`) para as estatísticas.
- **Link de edição:** token aleatório de 32 bytes no URL; na BD só o SHA-256
  (`submission_tokens`). Vale até 30 dias depois do prazo. `update_submission_by_token`
  respeita o prazo e as vagas, descontando a própria resposta.
- **Anti-spam por camadas:**
  - campo-armadilha (um bot recebe um "ok" falso);
  - tempo mínimo de 3 s, posto pelo browser (compatível com a página em cache);
  - limite de 10 envios / 10 min por IP e convite;
  - Turnstile só com `TURNSTILE_SECRET_KEY`.
    O rate limit é em memória, por instância: chega para abusos óbvios. Se for preciso,
    passa para um store partilhado (ex.: Upstash) sem mudar a interface.

### Emails (`lib/email/`)

- Transporte: Resend (API HTTP, sem SDK) → SMTP (`SMTP_URL`, Mailpit em dev/CI) → nada (log).
  O envio corre em `after()`, sem atrasar a resposta ao convidado.
- Templates em `lib/email/layout.ts`: HTML com estilos inline, cores do tema e conteúdo do
  convidado sempre escapado; versão em texto simples incluída.
- Aviso aos anfitriões: feature `email_notifications` + `events.settings.notify_each_response`
  (ligado por omissão).
- Resumo diário: feature `daily_digest` + `settings.daily_digest` (desligado por omissão).
  É gerado por `/api/cron/digest` (Vercel Cron, `CRON_SECRET`).
- As preferências mudam-se pela RPC `update_event_settings`, que aceita só estas duas chaves e só hosts e owner.

### Admin do cliente

- `features/admin/load.ts` lê tudo com a sessão do utilizador (RLS: membros e owner).
  - `canEdit` = owner, ou host com `admin_edit`;
  - o viewer só lê;
  - as Server Actions verificam de novo e o RLS é a barreira final.
- Filtros, ordenação e estatísticas são funções puras (`features/admin/responses.ts`),
  partilhadas pela tabela (browser, estado no URL) e pelas exportações
  (`/api/export/<slug>?format=xlsx|pdf&<filtros>`). Por isso o ficheiro tem exatamente o que está no ecrã.
- Exportações:
  - Excel com `exceljs` (folha de respostas + resumo), em todos os pacotes;
  - PDF com `@react-pdf/renderer` (A4 horizontal, cores do tema, fontes base do PDF), a partir do Premium.
- Apagar é soft delete (`deleted_at`): a linha sai da tabela, das estatísticas e das exportações.
- "Sem resposta" precisa de uma lista de convidados (links pessoais, Fase 7). Até lá, mostra "—".

### Funcionalidades por pacote

O motor de convites respeita as feature flags do pacote:

- `section_level: essential` → só hero, texto, programa, local, dress code, contactos, formulário e rodapé;
- contagem decrescente e calendário a partir do Premium;
- abertura com selo no Exclusivo;
- `max_locales`.

Os extras avulsos (`events.features`) sobrepõem-se ao pacote. As demos passaram para o
Exclusivo (casamento) e o Premium (aniversário).

## Fase 4 — Studio

### Rotas

- `(studio)/studio/(painel)/…`: AppDocument, marca A, só owner. Contém o painel, `convites/novo`, `convites/[id]` (editor), `clientes`, `tipos/[id]` e `temas/[id]`.
- `(studio)/studio/pre-visualizar/[id]/[lang]`:
  - root layout própria com o CSS dos convites;
  - lê o convite (também em rascunho) pelo RLS do owner (`features/studio/data.ts → previewEvent`) e reutiliza o `InviteView`;
  - `?tema=<base64url>` pré-visualiza tokens ainda não gravados, para o editor de temas.

### Gravação

- Server Actions em `features/studio/actions.ts`. Todas exigem o owner e o RLS volta a verificar.
- O editor grava sozinho (`useAutosave`, com debounce) e recarrega o iframe da pré-visualização.
- Ao gravar um convite, `updateTag(eventCacheTag(slug))` invalida a página pública. Ao gravar um tema, invalida todos os convites que o usam.
- Os presets do tipo (blocos e formulário) são **copiados** ao criar o convite, por isso mudar o tipo depois não mexe em convites existentes.
- Formulários com respostas não se apagam: ficam desativados, para não perder respostas.
- Datas: os inputs `datetime-local` são convertidos no fuso do evento (`lib/dates.ts`), não no fuso do servidor.

### Campos e editores

- `FieldEditor` edita valores em JSON a partir de um FieldSchema:
  - textos por língua (`{ pt, en }` quando o convite tem várias);
  - local, imagem, galeria e listas (recursivo).
    Serve os detalhes do convite e o conteúdo das secções (`blockEditorFields`).
- `SchemaBuilder`: construtor de perguntas e campos (tipo, PT/EN, obrigatório, opções, "mostrar só se", subcampos).
- `TokenEditor`: tokens do tema com contraste AA em tempo real (`themes/diff.ts → contrastChecks`). Os ajustes por convite guardam só a diferença para o tema base (`diffTokens`). No editor de temas, a gravação fica bloqueada se o contraste não chegar.
- **Imagens:** são carregadas pelo browser com a sessão do owner para `event-media/events/<id>/…`, pelas policies do Storage que já existiam. O `next/image` aceita o host do Supabase (`images.remotePatterns`).

### Clientes sem SMTP próprio

- "Criar acesso" faz `auth.admin.createUser`, se a conta ainda não existir, e depois `generateLink({ type: 'magiclink' })`.
- O Studio mostra um link `…/auth/confirm?token_hash=…&type=magiclink&next=/c/<slug>/admin` para enviar ao cliente. O `/auth/confirm` aceita `next` no URL.
- Isto funciona sem SMTP próprio no Supabase; com Resend, o link também segue por email.
- O limite de anfitriões (`multiple_hosts`) é verificado antes de dar acesso.

### Catálogo

- 15 temas novos (3 por tipo), com contraste testado.
- Blocos `people` (formadores, oradores e padrinhos, a partir dos campos do tipo) e `info` (preço, vagas, materiais, o que levar).
- No local, igreja e almoço (Batizado).
- Presets dos tipos atualizados numa migration de dados nova.

## Fase 5 — Site de marketing

### Rotas e dados

- `(marketing)/[locale]/…`: o root layout tem cabeçalho, rodapé e skip link. Páginas: início, `como-funciona`, `temas`, `pacotes`, `contacto`, `privacidade`, `termos` e `cookies`. Todas são pré-renderizadas para `pt` e `en`.
- `features/marketing/catalog.ts → getPublicCatalog()` lê pacotes, tipos e temas com um cliente anon **sem sessão**, dentro de `'use cache'` (`cacheTag('catalogo')`, `cacheLife('hours')`). As páginas ficam estáticas, e o RLS só deixa o anon ler o catálogo ativo.
- As demos (`DEMOS`) apontam para os convites `demo-*` através de `inviteBaseUrl`: subdomínio quando há domínio, `/c/<slug>` antes disso.

### SEO

- `pageMetadata()` gera o título, a descrição, o canonical, o hreflang (`pt-PT`, `en`, `x-default`) e a imagem OG (`/api/og/site?lang=`) de cada página. A página inicial inclui JSON-LD `Organization`.
- `robots.txt` é um route handler que depende do host. O proxy não trata `.txt`, por isso o pedido chega lá em qualquer host:
  - no host principal, indexa o site, mas não `/studio`, `/auth`, `/api`, `/c/` nem `/sites`;
  - nos convites, `Disallow: /`, exceto `/api/og/` (imagens de partilha).
- `sitemap.ts` lista as páginas de marketing × línguas, com alternativas. Os convites nunca entram.
- Lógica pura em `features/marketing/seo.ts`, com testes unitários.

### Pedidos de proposta (leads)

- Formulário em `/contacto` (`LeadForm`, `useActionState`) → Server Action `submitLead`:
  - anti-spam (`checkSpam`, chave `lead`, 5 por hora por IP) e validação Zod (`lead-schema.ts`);
  - insert em `leads` com a service role (`source = 'site'`, `consent_at`, `package_slug`, que é uma coluna nova numa migration nova);
  - em `after()`: email ao owner (`OWNER_EMAIL`, com `replyTo` = visitante) e confirmação ao visitante.
- Studio `/studio/pedidos`: lista com mudança de estado (`setLeadStatus`). Só o owner lê `leads` (RLS).

### Textos

- Tudo em `messages/*.json`, em `site.*`. Os preços (`packages.price_label`) e os textos legais estão marcados **PLACEHOLDER**, como manda a especificação. Os valores reais entram numa migration nova ou no Studio.

## Fase 6 — Domínios personalizados

### Host → convite

- `resolveRequest()` classifica qualquer host que não seja da plataforma como `custom-domain`.
- O proxy chama `resolve_custom_domain(host)`. É uma RPC `security definer` executável com a chave pública e devolve só `{slug, redirect_to}`, apenas para domínios `active` de convites publicados ou fechados.
- O resultado fica numa cache em memória por instância (`lib/custom-domains.ts`): 60 s quando encontra, 30 s quando não encontra. Pedidos simultâneos são juntados e um erro não fica em cache.
- Encontrado:
  - rewrite para `/sites/<slug>/…` (o mesmo `sitePath` dos subdomínios), com `basePath ''` e `X-Robots-Tag: noindex`;
  - um domínio secundário (`www`) → 308 para o principal (a Vercel também o faz com `redirect`);
  - `/admin*` → 308 para o endereço da plataforma, porque os Redirect URLs do Supabase Auth não incluem domínios de clientes.
  - As rotas `/api/*` (OG, .ics) são partilhadas em qualquer host.
- Nota: em `next start` local, o Next torna relativo um `Location` com o mesmo host do `request.url` (sempre `localhost`). Na Vercel o `request.url` tem o host real.

### Vercel Domains API (`lib/vercel/`)

- `createVercelDomains(config, fetch)` usa só os endpoints necessários, com os campos do OpenAPI oficial:
  - `POST /v10/projects/{id}/domains`;
  - `GET`/`DELETE /v9/projects/{id}/domains/{d}`;
  - `POST …/verify`;
  - `GET /v6/domains/{d}/config`.
- `vercelDomains()` lê as variáveis `VERCEL_*` e devolve `null` sem token. `VERCEL_API_URL` aponta para o mock nos testes.
- **Estado:** `active` = `verified` e `!misconfigured`; caso contrário `verifying`. Uma falha da API dá `error`, com `{code, message}` em `event_domains.vercel`.
- `dnsInstructions()` gera os registos a mostrar a partir das respostas (IP/CNAME recomendados e TXT de verificação), com valores por defeito sem API.

### Studio

- `features/domains/actions.ts` (só owner):
  - `addDomain`: num apex junta também `www.` com `redirect_to_primary`;
  - `checkDomainNow`;
  - `setDomainActive`: modo manual, sem API;
  - `removeDomain`: `status = 'removed'`, fica no histórico;
  - `saveRegistration`: upsert em `domain_registrations`.
- **Alertas:** `domainAlerts()` avisa da renovação a ≤ 30 dias (ou em atraso) e do fim do período incluído (±30 dias). Aparecem no painel e em `/studio/dominios`.
- **Tarefa diária:** `/api/cron/domains` volta a verificar os pendentes e envia um email ao owner nos marcos 30/14/7/3/1/0 dias e, em atraso, uma vez por semana.
- O link de partilha (Studio e admin do anfitrião) usa o domínio ativo quando existe (`publicInviteUrl`).

### Testes

- O mock `tests/mock-vercel/server.mjs` é o segundo `webServer` do Playwright. O e2e `domains.spec.ts` usa `--host-resolver-rules=MAP *.example 127.0.0.1` para simular o DNS já a apontar.

## Fase 7 — Convidados, analytics, lembretes, galeria e RGPD

### Dados

- Tabelas novas: `guests` (link pessoal `token` de 128 bits, `opened_at`, `open_count`, `reminded_at`, `max_party`), `guest_groups` e `event_photos`.
- `submissions.guest_id` passa a ter FK e um índice único parcial: uma resposta (não apagada) por convidado e formulário.
- **RLS:** o owner faz tudo, os membros leem e os anfitriões (`host`) escrevem. O pacote é verificado na app (`getEventFeatures`).
- **RPCs** (só service role):
  - `guest_open(slug, token, track)`;
  - `submit_form(…, p_guest_token)`, recriada; devolve `already_answered` e `too_many`;
  - `purge_event_data(event_id)`.
- `update_event_settings` aceita agora `reminders_enabled` e `reminder_days`.

### Link pessoal e visitas

- A página do convite fica em cache. O `GuestProvider` (cliente) lê `?g=` e faz `POST /api/track`. A rota:
  - conta a visita (`track_view`; ignora bots);
  - com token e `guest_links`, chama `guest_open` (com `track` só se houver `open_tracking`);
  - devolve `{name, maxParty, responded}`.
- O RSVP pré-preenche o nome, envia o token num campo hidden e mostra "já respondeu" quando é o caso. Não há cookies nem armazenamento no browser.
- O RSVP e o pedido de proposta enviam com `onSubmit` + `startTransition(action)`, em vez de `<form action>`, porque o React 19 limpa os campos depois de uma ação, incluindo depois de um erro.

### Lembretes e tarefa diária

- `features/guests/reminders.ts`:
  - os lembretes vão para convidados sem resposta e com email, nos `reminder_days` antes do prazo (o do formulário principal ou `rsvp_deadline`);
  - o envio automático é uma vez por convidado; o manual repete-se só depois de 24 h;
  - a regra é pura (`reminder-logic.ts`).
- **Cron único** `/api/cron/daily`, para caber nos limites do plano gratuito da Vercel: resumo, domínios, lembretes e retenção. Uma falha numa parte não impede as outras. As rotas `/api/cron/digest` e `/api/cron/domains` ficam para uso manual.

### Galeria

- O upload é feito com um signed upload URL (`createPhotoUpload`):
  - o servidor verifica o anfitrião ou owner e a feature, e gera o URL com a service role para `events/<id>/galeria/<uuid>.<ext>`;
  - o browser envia o ficheiro diretamente para o Storage;
  - depois, `addPhoto` regista a foto com a sessão do utilizador (RLS).
- O convite lê as fotos com `getEventPhotos` (`'use cache'` + `cacheTag('fotos:<slug>')`, invalidada pelas ações) e mostra a secção "Memórias".

### RGPD

- `runRetention()` procura os convites com `data_retention_until < now()` e `data_purged_at` nulo.
- Para cada um: apaga os ficheiros da galeria (API do Storage) e chama `purge_event_data`. Respostas ficam sem dados, e convidados, grupos e fotos são apagados.
- Mantêm-se a presença, o nº de pessoas e as visitas por dia.

## Nova marca: RSVP Studio (antes "Lacrado")

- **Muda tudo o que se vê:**
  - textos (`messages/*`), logótipo (selo com "R") e wordmark, títulos e metadados;
  - imagens OG, emails, templates do Supabase Auth, PDF e Excel, `.ics` (UID `@rsvpstudio.app`);
  - páginas 404/403 do proxy;
  - nome do tema universal ("Clássico") e conteúdo das demos (migration `…_rebrand_rsvp_studio.sql`).
- **Não muda, de propósito (identificadores internos, invisíveis para quem usa a app):**
  - cookies `lacrado_auth_next` e `lacrado_acesso_<slug>`, e o HKDF `'lacrado'`. Mudá-los terminaria sessões e acessos a convites com password;
  - o header `x-lacrado-base-path`, a chave `lacrado:aberto:*` do localStorage e o `project_id` do Supabase local;
  - o slug do tema `lacrado-classico`, o repositório, o projeto da Vercel e os emails de teste `@lacrado.test`.
- `lacrado` continua nos slugs reservados, e entram `rsvp`, `rsvpstudio` e `rsvp-studio`. O teste de sincronização lê a definição mais recente de `reserved_slugs()` nas migrations.
