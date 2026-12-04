> **Nota (2026-12-04):** a marca mudou de "Lacrado" para **RSVP Studio** (domínio de referência `rsvpstudio.app`). Esta é a especificação original e fica como estava.

# Lacrado — Plataforma de convites digitais

## Contexto

Vou construir **Lacrado**, uma plataforma para criar convites digitais em formato
one-page site, partilháveis por URL. O modelo de negócio é "done-for-you": **sou eu (dono da
plataforma) quem cria os convites** num backoffice privado; o cliente final compra um pacote,
dá-me a informação e recebe um link para partilhar com os convidados, mais acesso a uma área
de administração onde vê e gere as respostas (RSVP, alergias, etc.).

Inspiração de qualidade e ambiente: https://www.thedigitalyes.com/#/ (só convites de casamento).
Quero um nível de acabamento semelhante — elegante, editorial, emocional — mas **identidade
visual própria, não uma cópia**, e abrangendo vários tipos de evento.

Mercado inicial: Portugal. Todo o texto da interface em **português de Portugal (PT-PT, nunca
PT-BR)**, com i18n preparado para inglês desde o início (convites bilingues são comuns em
casamentos com convidados estrangeiros).

## Stack (obrigatória)

- **Next.js** (versão estável mais recente, App Router, Server Components, Server Actions), **TypeScript** estrito
- **Tailwind CSS** + **shadcn/ui** para backoffice/admin; componentes próprios para os convites
- **Supabase**: Postgres, Auth, Storage (imagens), Row Level Security em **todas** as tabelas
- Migrations versionadas em `supabase/migrations/` (Supabase CLI) + `supabase/seed.sql`
- Tipos gerados do schema (`supabase gen types`)
- **Vercel** para deploy (preview por PR, produção na `main`); **Vercel Domains API** para domínios personalizados
- **Zod** para validação (formulários e schemas dinâmicos)
- **next-intl** para i18n
- **Resend** (+ React Email) para emails transacionais
- Exportação: **exceljs** (Excel) e **@react-pdf/renderer** (PDF), gerados no servidor
- `next/og` para imagens Open Graph dinâmicas por convite
- Proteção anti-spam: Cloudflare Turnstile ou honeypot + rate limiting nos formulários públicos
- Testes: Vitest (unitários) + Playwright (e2e dos fluxos críticos)
- Sem secrets no código: tudo via variáveis de ambiente, com `.env.example` documentado

## As quatro superfícies da aplicação

1. **Site de marketing** (público) — `lacrado.pt`
2. **Backoffice / Studio** (só eu, role `owner`) — `/studio`
3. **Página do convite** (pública, para convidados) — `[slug].lacrado.pt` (ex.: `teresa-e-paulo.lacrado.pt`) ou domínio personalizado
4. **Admin do cliente** (login obrigatório) — `[slug].lacrado.pt/admin` (ou `[dominio-personalizado]/admin`)

O `middleware` resolve o host:
- domínio principal (`lacrado.pt`, `www`) → site de marketing, `/studio`, auth;
- subdomínio `*.lacrado.pt` → rewrite interno para `/sites/[slug]`;
- domínio personalizado registado em `event_domains` → rewrite para o convite correspondente (com cache).

Usar um **domínio wildcard** (`*.lacrado.pt`) na Vercel, com os nameservers do domínio na Vercel.
Manter uma lista de subdomínios reservados (`www`, `app`, `admin`, `studio`, `api`, `mail`, `demo`, …)
que não podem ser usados como slug. Em desenvolvimento local, suportar `slug.localhost:3000`.

## Conceitos centrais (arquitetura)

Desenha o sistema à volta de três conceitos independentes e combináveis. É isto que torna
"tipo personalizado" e "tema personalizado" naturais, em vez de casos especiais:

### 1. Blocos (secções da página)
Um convite é uma lista ordenada de **blocos** reutilizáveis, cada um com o seu schema de conteúdo:
`hero`, `envelope/abertura animada`, `contagem decrescente`, `a nossa história`, `programa/horário`,
`local + mapa + como chegar`, `dress code`, `alojamento`, `lista de presentes / IBAN / MB Way`,
`galeria`, `FAQ`, `contactos`, `formulário (RSVP e outros)`, `adicionar ao calendário`,
`mensagem/texto livre`, `rodapé`.
Cada bloco: componente React + schema Zod do conteúdo + definição dos campos do editor.

### 2. Tipos de evento
Um tipo de evento é um **preset**: que blocos aparecem por defeito, por que ordem, que campos o
formulário do backoffice pede, e que perguntas o RSVP tem por defeito.
Tipos iniciais: Casamento, Aniversário, Noivado, Batizado, Churrasco/BBQ, Workshop, Evento
corporativo, **Personalizado** (começa vazio; escolho os blocos à mão).
Exemplos de diferenças:
- Casamento: noivos, cerimónia + copo-d'água (locais distintos), história, padrinhos, dress code, alojamento, presentes, RSVP com acompanhantes, menu e alergias
- Workshop: título, formador(es), agenda, vagas, preço, materiais, inscrição em vez de RSVP
- Corporativo: empresa, logótipo, agenda, oradores, inscrição com empresa/cargo
- Batizado: nome da criança, padrinhos, igreja + almoço
Os tipos são guardados na BD (`event_types`, com `field_schema` e `default_blocks` em JSONB) para
eu poder criar novos tipos no Studio sem deploy.

### 3. Temas
Um tema é um conjunto de **design tokens** (paleta, tipografia título/corpo, ornamentos/ilustrações,
estilo de botões, cantos, texturas de fundo, animações de entrada, estilo do envelope/abertura).
Cada tipo de evento tem 3–4 temas pré-definidos + opção **tema personalizado** (editor de tokens
com pré-visualização ao vivo, partindo de um tema existente). Guardar em `themes.tokens` (JSONB);
o convite pode ter `theme_overrides` por cima do tema base. Aplicar via CSS variables.

### Formato dos schemas de campos
Define um formato JSON simples para campos dinâmicos (usado tanto pelo formulário do Studio como
pelo RSVP), convertido em Zod em runtime. Tipos de campo: `text`, `textarea`, `richtext`, `date`,
`time`, `datetime`, `number`, `select`, `multiselect`, `checkbox`, `email`, `phone`, `image`,
`gallery`, `location` (morada + coordenadas), `url`, `repeater` (lista de itens, ex.: programa).
Cada campo: `key`, `label` (i18n), `type`, `required`, `options`, `help`, `default`.

## Modelo de dados (proposta — melhora se fizer sentido e explica porquê)

- `profiles` — id (= auth.users), nome, email, `role` (`owner` | `client`)
- `event_types` — slug, nome (i18n), ícone, `field_schema`, `default_blocks`, `default_rsvp_schema`, ativo, ordem
- `themes` — nome, `event_type_id` (nullable = universal), `tokens`, imagem de preview, `is_custom`
- `events` — slug único, `event_type_id`, `theme_id`, `theme_overrides`, `content` (JSONB por bloco),
  `blocks` (ordem/visibilidade), `rsvp_schema`, `status` (`draft` | `published` | `closed` | `archived`),
  `package`, `locale(s)`, data do evento, prazo de RSVP, password opcional da página, `published_at`
- `event_members` — event_id, user_id, role (`host` | `viewer`) → permite dois anfitriões (ex.: noivos)
- `event_domains` — event_id, domínio, estado de verificação, dados da Vercel
- `guests` (fase 7) — event_id, nome, email/telefone, grupo, nº máx. de pessoas, `token` para link pessoal, `opened_at`
- `submissions` — event_id, guest_id (nullable), `form_key`, `data` (JSONB), `attending`, `party_size`,
  origem (`guest` | `admin`), timestamps, soft delete
- `leads` — pedidos de contacto/catálogo do site de marketing
- `packages` — nome, preço, features (para o site de marketing, editável no Studio)
- `page_views` — contagem agregada de visitas por convite (sem dados pessoais)
- Supabase Storage: bucket `event-media` (imagens dos convites) e `theme-assets`

RLS: `owner` acede a tudo; `client` só aos eventos onde é membro; público (anon) só lê eventos
`published` através de queries do servidor. Submissões públicas entram por Server Action com
validação Zod + rate limit + anti-spam, nunca por insert direto do browser.

## Funcionalidades por superfície

### Site de marketing
- Home com proposta de valor, "como funciona" (3 passos), tipos de evento, galeria de temas
- Página por tipo de evento (`/casamentos`, `/aniversarios`, …) com temas e exemplos
- **Demos ao vivo**: convites de exemplo reais (seed) que se podem abrir e experimentar, incluindo o RSVP
- Pacotes e preços (vindos da tabela `packages`), comparação de funcionalidades
- FAQ, testemunhos (placeholders), contacto / pedido de catálogo → grava em `leads` + email para mim
- Páginas legais: Privacidade, Termos, Cookies (RGPD), banner de cookies só se houver analytics não essenciais
- SEO: metadata, sitemap, robots, OG images; Lighthouse ≥ 90 em todas as métricas

### Studio (backoffice, só `owner`)
- Dashboard: convites por estado, próximos eventos, últimos RSVPs, leads novos
- **Assistente de criação**: tipo → tema → conteúdo (formulário dinâmico do tipo) → blocos (reordenar,
  mostrar/esconder, adicionar) → RSVP (ativar perguntas, criar perguntas personalizadas) → pré-visualização
  → publicar
- **Pré-visualização ao vivo** lado a lado, com toggle telemóvel/desktop
- Upload e recorte de imagens (Supabase Storage, otimizadas via `next/image`)
- Gerir clientes: convidar cliente por email (magic link) e associá-lo a um ou mais eventos
- Gerir domínios personalizados (adicionar, ver instruções DNS, estado de verificação)
- Editor de tipos de evento e de temas (incluindo criar personalizados)
- Duplicar convite, mudar estado, arquivar, ver como cliente
- Gerir leads e pacotes

### Página do convite (convidados)
- **Mobile-first** (90% dos convidados abre pelo WhatsApp): rápida, leve, animações subtis e com `prefers-reduced-motion`
- Preview bonito ao partilhar (OG image gerada com nomes, data e tema)
- Adicionar ao calendário (.ics + Google Calendar), abrir no Google Maps / Waze
- Formulário(s) configurados no Studio; confirmação visual + email de confirmação opcional ao convidado
- Permitir ao convidado **editar a resposta** (link mágico no email de confirmação)
- Fecho automático do RSVP após o prazo; estado "evento terminado" depois da data
- Password opcional da página; `noindex` por defeito (convites não devem aparecer no Google)
- Consentimento RGPD no formulário e link para política de privacidade
- Acessibilidade AA (contraste, labels, navegação por teclado)

### Admin do cliente
- Login (email + magic link ou password) via Supabase Auth; só membros do evento entram
- Resumo: confirmados / não vão / sem resposta, total de pessoas, contagem de restrições alimentares e opções de menu
- Tabela de respostas com colunas geradas a partir do `rsvp_schema`, pesquisa, filtros, ordenação
- **Adicionar, editar e apagar** entradas (com confirmação; soft delete)
- **Exportar para Excel e PDF** (respeitando filtros ativos; PDF com layout limpo do tema)
- Notificação por email a cada nova resposta (on/off) e resumo diário opcional
- Ver o convite e copiar o link / QR code para partilha

## Domínios personalizados (pacote Exclusivo)

Sou eu que compro o domínio e o cobro ao cliente. Fluxo:
- Compro o domínio (via Vercel se a extensão for suportada; `.pt` e outras extensões que a Vercel
  não venda, num registrar externo, apontando o DNS para a Vercel)
- Registo no Studio: domínio, registrar, data de compra, **data de renovação**, custo e preço cobrado
- Alerta no dashboard do Studio 30 dias antes da renovação, e quando o período incluído no pacote termina

- Adicionar o domínio ao projeto Vercel via API (`POST /v10/projects/{id}/domains`), mostrar ao
  cliente/a mim os registos DNS necessários, verificar periodicamente o estado, SSL automático
- Suportar `www` + apex com redirect
- Middleware faz o mapping host → evento (com cache)

## Design

- Direção: elegante, editorial, com muito espaço em branco, tipografia serif expressiva nos títulos
  combinada com sans-serif limpa no corpo, detalhes ilustrados/ornamentos discretos, micro-animações
  ao fazer scroll, abertura tipo envelope opcional.
- O site de marketing tem identidade própria, construída à volta do nome **Lacrado** (um convite selado com lacre, o selo de
  cera dos convites clássicos; tom elegante com um toque de humor: "está lacrado" = está confirmado). **Propõe-me 3 direções visuais** (paleta, tipografia, logótipo/monograma,
  exemplo de hero) antes de implementar. Uma das direções pode partir desta ideia: papel creme,
  vermelho-lacre/bordeaux, dourado suave e carvão; serif de alto contraste nos títulos + sans neutra;
  logótipo em forma de selo de cera com monograma.
- Interação de assinatura (opcional por convite): o convite abre ao "quebrar o selo de lacre".
- Criar 3–4 temas por tipo, com personalidades distintas (ex.: clássico/romântico, moderno/minimal,
  boho/natural, festivo/colorido). Para BBQ, workshops e corporativo os temas devem ser mais
  descontraídos ou profissionais, não "de casamento".
- Usar apenas fontes com licença livre (Google Fonts) e ilustrações próprias/SVG ou com licença comercial.
- **Não reproduzir textos, imagens, logótipos nem layouts do site de inspiração.**

## Pacotes (proposta inicial — preços como placeholders)

Os pacotes ficam na tabela `packages` e as funcionalidades são controladas por **feature flags por
convite** (`events.package` + `events.features` JSONB para extras avulsos), nunca por `if` espalhados.

| | Essencial | Premium | Exclusivo |
|---|---|---|---|
| Endereço | `slug.lacrado.pt` | `slug.lacrado.pt` | domínio próprio (1.º ano incluído) + `slug.lacrado.pt` |
| Temas | 1 tema pré-definido | todos os temas + ajuste de cores e fontes | tema 100% personalizado |
| Secções | essenciais (hero, detalhes, local, RSVP) | todas (história, programa, galeria, presentes, alojamento, FAQ…) | todas + secções à medida |
| Línguas | 1 | 2 | ilimitadas |
| RSVP | perguntas pré-definidas (presença, nº de pessoas, alergias) | perguntas personalizadas | perguntas personalizadas + vários formulários |
| Admin do cliente | lista de respostas + exportação Excel | + editar/apagar, estatísticas, PDF, notificações por email | + vários anfitriões, resumo diário |
| Convidados | — | links pessoais + saber quem abriu + lembretes | + importação de lista e grupos |
| Extras | — | contagem decrescente, adicionar ao calendário | save-the-date, animação do selo, música, galeria pós-evento |
| Revisões | 1 ronda | 3 rondas | ilimitadas até publicar |
| Online após o evento | 3 meses | 12 meses | 24 meses |

Extras avulsos (a qualquer pacote): língua adicional, ronda de revisão extra, save-the-date,
domínio próprio, extensão do período online. O Studio regista as rondas de revisão usadas por convite.

## Fora de âmbito (por agora)

- Self-service completo para clientes criarem e pagarem sozinhos (deixar a arquitetura preparada)
- Pagamentos online (Stripe) — fase futura
- Envio de convites por WhatsApp/SMS automatizado
- Apps nativas

## Fases de entrega

Trabalha por fases. **No fim de cada fase pára**, resume o que foi feito, como testar, e espera
pela minha validação antes de avançar. Faz commits pequenos e com mensagens claras.

**Fase 0 — Fundação**
Projeto Next.js + TS + Tailwind + shadcn/ui + ESLint/Prettier, clientes Supabase (server/browser/
middleware), `.env.example`, estrutura de pastas, i18n base, CI (lint + typecheck + testes) no
GitHub Actions, deploy na Vercel funcional.
✅ Aceitação: página "hello" em produção na Vercel ligada ao meu Supabase; CI verde.

**Fase 1 — Dados, auth e permissões**
Migrations de todas as tabelas, RLS, roles, seed com tipos de evento e temas, login para `owner`
e `client`, proteção de `/studio` e `/admin`.
✅ Aceitação: testes que provam que um cliente não consegue ler dados de outro evento.

**Fase 2 — Motor de convites**
Sistema de blocos + temas + renderização pública em `slug.lacrado.pt` (e `slug.localhost` em dev). Casamento e Aniversário com 3 temas
cada, OG image, calendário, mapas, password opcional, `noindex`.
✅ Aceitação: 2 convites de demo completos, bonitos em telemóvel, Lighthouse mobile ≥ 90.

**Fase 3 — Formulários e admin do cliente**
RSVP dinâmico, anti-spam, emails de confirmação/notificação, admin do cliente com tabela, CRUD,
estatísticas, exportação Excel/PDF.
✅ Aceitação: e2e Playwright — convidado responde → cliente vê, edita e exporta.

**Fase 4 — Studio**
Assistente de criação com pré-visualização ao vivo, upload de imagens, gestão de clientes, restantes
tipos de evento e temas, editor de tipo personalizado e tema personalizado.
✅ Aceitação: crio um convite de Workshop do zero, sem tocar em código, e publico-o.

**Fase 5 — Site de marketing**
Todas as páginas, demos ao vivo, pacotes, formulário de leads, páginas legais, SEO.

**Fase 6 — Domínios personalizados**
Integração Vercel Domains API, UI no Studio (incl. datas de renovação e alertas), middleware por host.
✅ Aceitação: um domínio de teste meu serve um convite com SSL.

**Fase 7 — Extras**
Links pessoais por convidado + lista de convidados (importar CSV) + tracking de abertura, analytics
simples por convite, lembretes por email antes do prazo de RSVP, galeria pós-evento.

## Regras de trabalho

- Antes de começar, lê este documento todo e faz-me perguntas sobre o que estiver ambíguo.
- Propõe primeiro um plano técnico (estrutura de pastas, schema SQL, formato dos blocos/temas) para eu aprovar.
- Nunca inventes preços nem textos legais definitivos: usa placeholders claramente marcados.
- Nunca coloques chaves no código nem no chat; usa variáveis de ambiente.
- Toda a alteração ao schema é uma migration nova (nunca editar migrations já aplicadas).
- Mantém um `README.md` com setup local, variáveis de ambiente e como fazer deploy, e um
  `docs/ARCHITECTURE.md` com as decisões tomadas.

## Variáveis de ambiente esperadas

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_ROOT_DOMAIN=lacrado.pt
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
EMAIL_FROM=
OWNER_EMAIL=
VERCEL_API_TOKEN=
VERCEL_PROJECT_ID=
VERCEL_TEAM_ID=
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
```

## Decisões já tomadas

1. Nome: **Lacrado**. Domínio principal: `lacrado.pt`
2. Convites em subdomínio: `slug.lacrado.pt` (domínio wildcard na Vercel)
3. Pacotes: proposta acima (podes sugerir melhorias)
4. Domínios personalizados: comprados por mim e cobrados ao cliente
5. Identidade visual: propõe 3 direções antes de implementar
6. Idiomas no lançamento: PT-PT + EN
7. Retenção dos dados dos convidados após o evento (RGPD): igual ao período online do pacote; depois disso, anonimizar ou apagar automaticamente
