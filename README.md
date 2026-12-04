# RSVP Studio

Plataforma de convites digitais (one-page sites partilháveis por URL), no modelo
_done-for-you_: o dono da plataforma cria os convites num backoffice privado (Studio) e
cada cliente recebe o link do convite e acesso a uma área onde gere as respostas.

- Especificação completa: [`PROMPT-plataforma-convites.md`](./PROMPT-plataforma-convites.md)
- Decisões técnicas: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)
- **O que falta fazer** (domínio, emails, textos legais, opcionais, próximas fases):
  [`docs/TODO.md`](./docs/TODO.md) — atualizado em cada fase

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript estrito · Tailwind CSS v4 ·
shadcn/ui · Supabase (Postgres, Auth, Storage, RLS) · next-intl · Zod · Vitest · Playwright ·
Vercel.

## Estado

| Fase                         | Estado        |
| ---------------------------- | ------------- |
| 0 — Fundação                 | ✅ concluída  |
| 1 — Dados, auth e permissões | ✅ concluída  |
| 2 — Motor de convites        | ✅ concluída  |
| 3 — Formulários e admin      | ✅ concluída  |
| 4 — Studio                   | ✅ concluída  |
| 5 — Site de marketing        | ✅ concluída  |
| 6 — Domínios personalizados  | ✅ concluída  |
| 7 — Extras                   | 🔍 em revisão |

## Requisitos

- Node.js 24 LTS (ver `.nvmrc`; funciona a partir do 22)
- pnpm 10 (`corepack enable` ativa a versão fixada em `package.json`)
- Docker (para o Supabase local). O [Supabase CLI](https://supabase.com/docs/guides/local-development)
  já vem nas devDependencies (`pnpm exec supabase …`).

## Setup local

```bash
pnpm install
```

Arrancar o Supabase local (Postgres, Auth, Storage, Mailpit). A primeira vez descarrega as
imagens Docker; aplica as migrations e o seed de teste:

```bash
pnpm db:start
```

```bash
cp .env.example .env.local
```

Preencher `.env.local` com os valores do Supabase **local** (URL `http://127.0.0.1:54321`,
_Publishable key_ e _Secret key_):

```bash
pnpm exec supabase status
```

E arrancar a app:

```bash
pnpm dev
```

### Utilizadores de teste (só local)

O `supabase/seed.sql` cria estes utilizadores. O login é por email: o código de 6 dígitos e o
link chegam ao **Mailpit** em http://127.0.0.1:54324 (nenhum email sai do teu computador).

| Email                    | Papel                              | Onde entra                                   |
| ------------------------ | ---------------------------------- | -------------------------------------------- |
| `owner@lacrado.test`     | owner                              | http://localhost:3000/studio                 |
| `cliente-a@lacrado.test` | host do convite `teresa-e-paulo`   | http://localhost:3000/c/teresa-e-paulo/admin |
| `cliente-b@lacrado.test` | host do convite `festa-da-ana`     | http://festa-da-ana.localhost:3000/admin     |
| `viewer-a@lacrado.test`  | viewer (só lê) de `teresa-e-paulo` | http://localhost:3000/c/teresa-e-paulo/admin |

(Para scripts e testes de integração, todos têm a password `lacrado-dev-123`. Só existe no
Supabase local.)

| URL                              | O que é                                   |
| -------------------------------- | ----------------------------------------- |
| http://localhost:3000            | Site de marketing (PT-PT)                 |
| http://localhost:3000/en         | Site de marketing (inglês)                |
| http://teste.localhost:3000      | Convite com o slug `teste` (subdomínio)   |
| http://localhost:3000/c/teste    | O mesmo convite pelo fallback por caminho |
| http://localhost:3000/api/health | Estado da app e da ligação ao Supabase    |

Os subdomínios `*.localhost` funcionam sem configuração no Chrome, Edge e Firefox.

## Variáveis de ambiente

Todas estão documentadas em [`.env.example`](./.env.example) e são validadas com Zod em
`src/lib/env/` — se faltar uma obrigatória, a app falha ao arrancar/compilar com uma
mensagem clara. **Nunca** fazer commit de valores reais (`.env*` está no `.gitignore`).

| Variável                                                  | Obrigatória | Onde se obtém / notas                                                                                                  |
| --------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                    | sim         | URL público do site, sem barra final                                                                                   |
| `NEXT_PUBLIC_ROOT_DOMAIN`                                 | sim         | Domínio dos convites, só o host (`rsvpstudio.app`; em dev `localhost:3000`)                                            |
| `NEXT_PUBLIC_SUPABASE_URL`                                | sim         | Supabase → Project Settings → API                                                                                      |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                           | sim         | Supabase → API Keys → _Publishable key_ (ou a _anon key_ em projetos antigos)                                          |
| `SUPABASE_SERVICE_ROLE_KEY`                               | sim         | Supabase → API Keys → _Secret key_ (ou _service_role_). **Só servidor**                                                |
| `SITE_COOKIE_SECRET`                                      | não         | Chave dos cookies de acesso a convites com password (≥ 32 caracteres). Sem ela, deriva-se da chave secreta do Supabase |
| `RESEND_API_KEY`, `EMAIL_FROM`                            | não (\*)    | Resend → API Keys; `EMAIL_FROM` = remetente de um domínio verificado. (\*) Sem elas a app não envia emails             |
| `SMTP_URL`                                                | só dev/CI   | `smtp://127.0.0.1:54325` — emails da app para o Mailpit local (`http://127.0.0.1:54324`). Vazio em produção            |
| `CRON_SECRET`                                             | não         | Protege a tarefa diária (`/api/cron/daily`: resumo, domínios, lembretes, RGPD). Sem ela não corre                      |
| `OWNER_EMAIL`                                             | não         | O teu email: pedidos de proposta e alertas de renovação de domínios                                                    |
| `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` | não         | Domínios próprios pela API (ver "Domínios personalizados"). Sem elas, adiciona-se o domínio à mão na Vercel            |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`              | não         | Cloudflare Turnstile (anti-spam). Com as duas, o widget aparece no RSVP e é verificado no servidor                     |

## Scripts

| Comando                      | O que faz                                                                                 |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm dev`                   | Servidor de desenvolvimento (Turbopack)                                                   |
| `pnpm build`                 | Build de produção                                                                         |
| `pnpm start`                 | Servir o build de produção                                                                |
| `pnpm lint`                  | ESLint (zero avisos)                                                                      |
| `pnpm typecheck`             | Gera os tipos das rotas e corre o `tsc`                                                   |
| `pnpm format`                | Prettier (escreve) · `pnpm format:check` só verifica                                      |
| `pnpm test`                  | Testes unitários (Vitest)                                                                 |
| `pnpm test:e2e`              | Testes e2e (Playwright) — exige `pnpm build` antes; `E2E_SUPABASE=1` inclui os de login   |
| `pnpm test:integration`      | Testes de integração contra o Supabase local (RLS com sessões reais)                      |
| `pnpm db:start` / `db:stop`  | Liga / desliga o Supabase local                                                           |
| `pnpm db:reset`              | Recria a BD local: migrations + `supabase/seed.sql`                                       |
| `pnpm db:test`               | Testes de RLS em SQL (pgTAP, `supabase/tests/`)                                           |
| `pnpm db:types`              | Regenera `src/types/database.ts` a partir do schema                                       |
| `pnpm lighthouse`            | Lighthouse (telemóvel) às demos; falha abaixo de 90 — exige a app a correr (`pnpm start`) |
| `pnpm owner:promote <email>` | Promove um utilizador existente a owner (usa a service role do `.env.local`)              |

Na primeira vez, instalar o browser do Playwright:

```bash
pnpm exec playwright install chromium
```

## Convidados, lembretes e galeria (Fase 7)

Na área do anfitrião (`/c/<slug>/admin`), conforme o pacote:

| Funcionalidade                                                           | Pacote             |
| ------------------------------------------------------------------------ | ------------------ |
| **Convidados** com link pessoal (`…/?g=<token>`), copiar ou WhatsApp     | Premium, Exclusivo |
| Saber **quem abriu** o convite (data e nº de vezes) e **sem resposta**   | Premium, Exclusivo |
| **Lembretes** por email antes do prazo (automáticos ou "Enviar agora")   | Premium, Exclusivo |
| **Importar lista** (CSV: nome, email, telefone, grupo, pessoas) e grupos | Exclusivo          |
| **Galeria pós-evento** (secção "Memórias" no fim do convite)             | Exclusivo          |
| **Visitas** por dia (30 dias) e taxa de resposta                         | Premium, Exclusivo |

Pelo link pessoal, o convite cumprimenta o convidado pelo nome, pré-preenche o RSVP, liga a
resposta ao convidado (uma resposta por convidado e no máximo as pessoas previstas) e regista
a abertura. A contagem de visitas é agregada por dia, sem cookies. A galeria também se gere
no Studio (separador **Galeria** do editor).

**RGPD:** a tarefa diária apaga os dados pessoais (convidados, respostas, fotos) dos convites
cujo `data_retention_until` já passou, mantendo só números agregados.

## Domínios personalizados (Fase 6)

Um convite pode abrir num domínio próprio (pacote Exclusivo, ou como extra avulso). No Studio,
no editor do convite → separador **Domínio**:

1. Escrever o domínio (ex.: `teresaepaulo.pt`, ou `convite.teresaepaulo.pt`). Num domínio
   principal, o `www.` é adicionado também e redireciona para ele.
2. O Studio mostra os **registos DNS** a criar no registrar (A `@` → IP da Vercel; CNAME `www`
   ou do subdomínio → `cname.vercel-dns.com`; TXT `_vercel` se a Vercel pedir verificação).
3. Quando o DNS propagar, **Verificar agora**: o estado passa a **Ativo** e o SSL é emitido pela
   Vercel. A partir daí o domínio serve o convite (o proxy guarda o mapeamento em cache 60 s).
4. Em **Compra e renovação**: registrar, datas, custo e preço cobrado. O painel do Studio e a
   página **Domínios** (`/studio/dominios`) avisam 30 dias antes da renovação e do fim do
   período incluído no pacote. Com `CRON_SECRET` + `OWNER_EMAIL`, também chega um email.

A área do anfitrião (`/admin`) no domínio próprio redireciona para o endereço da plataforma.

**Com a API da Vercel** (recomendado): criar um token em Vercel → Account Settings → Tokens
(âmbito: a equipa do projeto), e definir na Vercel `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`
(Project → Settings → General) e, se o projeto for de uma equipa, `VERCEL_TEAM_ID`. O Studio
adiciona e remove o domínio no projeto e lê o estado. Uma tarefa diária volta a verificar os
pendentes.

**Sem a API:** adicionar o domínio à mão em Vercel → Project → Settings → Domains e, quando o
convite já abrir no domínio, carregar em **Marcar como ativo** no Studio.

Nos testes, a app fala com um mock da API (`tests/mock-vercel/server.mjs`, arrancado pelo
Playwright).

## Site de marketing (Fase 5)

Site público em PT-PT (`/`) e inglês (`/en/…`), com a marca A:

| Página                                  | O que tem                                                            |
| --------------------------------------- | -------------------------------------------------------------------- |
| `/`                                     | Apresentação, como funciona, exemplos, pacotes, perguntas frequentes |
| `/como-funciona`                        | Os passos do pedido à publicação e o que o anfitrião recebe          |
| `/temas`                                | Os temas do catálogo por tipo de evento e os **convites de exemplo** |
| `/pacotes`                              | Cartões, comparação detalhada e extras (preços **PLACEHOLDER**)      |
| `/contacto`                             | Pedido de proposta (`?pacote=premium` pré-seleciona o pacote)        |
| `/privacidade` · `/termos` · `/cookies` | Textos legais **PLACEHOLDER**, a rever por um jurista                |
| `/robots.txt` · `/sitemap.xml`          | SEO (os convites nunca são indexados)                                |

Os pacotes, temas e tipos vêm da base de dados (cache de horas). Um **pedido de proposta**
fica na tabela `leads`, com anti-spam (campo-armadilha, tempo mínimo, limite por IP e
Turnstile se houver chaves). Avisa o owner por email (`OWNER_EMAIL`) e envia uma confirmação ao
visitante, quando houver emails ligados. Os pedidos aparecem no Studio em **Pedidos**
(`/studio/pedidos`), onde se muda o estado: novo, contactado, ganho, perdido ou spam.

## Convites (Fase 2)

Com a app a correr (`pnpm dev` ou `pnpm build && pnpm start`) e o Supabase local:

| Endereço                                             | O que é                                                     |
| ---------------------------------------------------- | ----------------------------------------------------------- |
| `/c/demo-casamento`                                  | Casamento, tema Clássico (quebrar o selo), PT + EN          |
| `/c/demo-casamento-romantico` · `-minimal` · `-boho` | O mesmo casamento nos 3 temas de Casamento                  |
| `/c/demo-aniversario` · `-noturno` · `-pastel`       | Aniversário nos 3 temas de Aniversário                      |
| `/c/demo-casamento/en`                               | Versão em inglês (seletor de língua no canto)               |
| `demo-casamento.localhost:3000`                      | O mesmo convite por subdomínio (como `slug.rsvpstudio.app`) |
| `/c/jantar-secreto`                                  | Convite com password (`segredo`) — só no seed local         |
| `/api/ics/<slug>?lang=pt` · `/api/og/<slug>`         | Ficheiro de calendário · imagem de partilha                 |

Os 7 convites `demo-*` vêm de uma migration de dados, por isso existem também em produção
(`https://lacrado-dusky.vercel.app/c/demo-casamento`). Todo o conteúdo é fictício.

## Studio (Fase 4)

Backoffice do dono da plataforma em `/studio` (só owner; entrar com o email da conta):

- **Convites** — lista com estado e respostas; **Novo convite**: tipo → nome, endereço,
  data, pacote e línguas → rascunho com as secções e o formulário do tipo.
- **Editor** — separadores Básicos, Detalhes, Secções, Tema, Formulários, Anfitriões e
  Publicar, com gravação automática e **pré-visualização ao vivo** (telemóvel/computador,
  PT/EN). Imagens carregadas para o Supabase Storage (bucket `event-media`, até 10 MB).
- **Clientes** — criar o acesso de um cliente e obter um **link de acesso para enviar por
  WhatsApp** (funciona sem SMTP próprio; com Resend, segue também por email). No editor, em
  "Anfitriões", dá-se acesso a um convite como anfitrião ou só de leitura.
- **Tipos de evento** e **Temas** — editores com construtor de campos, secções por defeito,
  tokens de cor/letra com verificação de contraste e pré-visualização de temas por gravar.

Ao publicar (ou gravar um convite publicado) a página pública é atualizada de imediato.

## Respostas e área do anfitrião (Fase 3)

- **RSVP:** o bloco `form` mostra os campos do formulário do convite. As respostas entram pela
  Server Action `submitResponse` → RPC `submit_form` (prazo, vagas e consentimento na BD).
  Depois de responder, o convidado recebe o link para alterar a resposta (`…/resposta/<token>`).
- **Anti-spam:** campo-armadilha, tempo mínimo de 3 s, limite por IP e, com chaves, Turnstile.
- **Emails:** confirmação ao convidado (se deixar email) e aviso aos anfitriões a cada resposta;
  resumo diário opcional. Localmente vão para o Mailpit: <http://127.0.0.1:54324>.
- **Admin** (`/c/<slug>/admin`): resumo, tabela com pesquisa/filtros/ordenação, adicionar,
  editar e apagar (soft delete), exportar Excel e PDF com os filtros ativos, link + QR code e
  preferências de notificação. O que aparece depende do pacote (feature flags).

Para experimentar localmente (seed): responder em `/c/rsvp-teste` e entrar em
`/c/rsvp-teste/admin` com `anfitriao-e2e@lacrado.test` (o código chega ao Mailpit).

### Ativar em produção (quando houver domínio)

1. **Emails (Resend, plano gratuito):** criar conta em resend.com, adicionar o domínio
   (`rsvpstudio.app`) e os registos DNS que o Resend indica; criar uma API key.
   Na Vercel: `RESEND_API_KEY` e `EMAIL_FROM` (ex.: `RSVP Studio <convites@rsvpstudio.app>`).
   Até lá, o RSVP funciona e as respostas ficam guardadas; só não sai email.
2. **Turnstile (opcional, gratuito):** Cloudflare → Turnstile → Add widget, com os hostnames
   `lacrado-dusky.vercel.app` (e mais tarde `rsvpstudio.app` e `*.rsvpstudio.app`); modo _Managed_.
   Na Vercel: `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`.
3. **Tarefa diária** (`/api/cron/daily`: resumo aos anfitriões, domínios, lembretes e retenção RGPD): na Vercel, `CRON_SECRET` (gerar com `openssl rand -base64 32`).
   A tarefa agendada está em `vercel.json` (todos os dias às 08:00 UTC).

## Base de dados

- Toda a alteração ao schema é uma **migration nova** em `supabase/migrations/`
  (`pnpm exec supabase migration new <nome>`). Nunca editar uma migration já aplicada.
- Depois de mudar o schema: `pnpm db:reset`, `pnpm db:test`, `pnpm db:types` e commit dos tipos.
- `supabase/seed.sql` tem só dados de teste e **nunca** vai para produção. O catálogo (tipos de
  evento, temas, pacotes) é uma migration de dados (`*_seed_catalog.sql`).
- Modelo de dados e permissões: ver `docs/ARCHITECTURE.md`.

## CI

`.github/workflows/ci.yml` corre em cada PR e em cada push para `main`:

1. formatação → lint → typecheck → testes unitários;
2. Supabase local efémero → testes de RLS (pgTAP) → tipos atualizados → testes de integração;
3. build → testes e2e (incluindo login por código e permissões).

Não precisa de secrets: usa o Supabase local do próprio CI.

`.github/workflows/db-deploy.yml` aplica as migrations ao Supabase de **produção** quando
entram na `main` (`supabase db push`). Nos PRs que mexem em migrations faz só um ensaio
(`--dry-run`): confirma os secrets e mostra o que vai ser aplicado, sem alterar nada. Precisa de três secrets no GitHub
(**Settings → Secrets and variables → Actions → New repository secret**):

| Secret                  | Onde se obtém                                                                                                                                                                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SUPABASE_ACCESS_TOKEN` | supabase.com → avatar → **Account preferences → Access Tokens → Generate new token**                                                                                                                                                                               |
| `SUPABASE_DB_PASSWORD`  | A password da base de dados. Não pode ser consultada, só redefinida: **Database → Settings → Reset database password** ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/database/settings)). Redefini-la não afeta a app, que usa as API keys. |
| `SUPABASE_PROJECT_REF`  | O identificador do projeto: a parte antes de `.supabase.co` no URL do projeto                                                                                                                                                                                      |

## Supabase de produção (passos manuais, uma vez)

No painel do Supabase do projeto. Os links abrem diretamente a página certa do projeto
`jwmxwiihajrhbujeilgi`: noutro projeto, troca o ref no URL.

1. **Authentication → Sign In / Providers → Email**
   ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/providers)): desligar **Allow new users to sign up**
   (os clientes são convidados; ninguém se regista sozinho). Manter o provider Email ligado.
2. **Authentication → URL Configuration**
   ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/url-configuration)):
   - _Site URL_: `https://lacrado-dusky.vercel.app` (mais tarde `https://rsvpstudio.app`);
   - _Redirect URLs_: `https://lacrado-dusky.vercel.app/**`, `https://*-after26.vercel.app/**`
     (previews) e `http://localhost:3000/**`. Quando houver domínio: `https://rsvpstudio.app/**` e
     `https://*.rsvpstudio.app/**`.

   O passo "Configuração do Auth (produção)" do `db-deploy.yml` mostra no log estes valores
   e avisa se faltar algum.

### Emails de login: sem custos até haver clientes reais

Sem um SMTP próprio, o servidor de email incluído no Supabase **só envia para os membros da
equipa** da organização no Supabase e no máximo **2 emails por hora**. Nesse modo o painel também
não deixa editar os templates. Para já chega:

- cria o teu utilizador com o **mesmo email da tua conta Supabase**;
- o email que recebes é o do Supabase, em inglês e só com um link (sem o código de 6
  dígitos). Carrega no link e entras: o `/auth/confirm` aceita os dois formatos.

Antes do primeiro cliente real (Fase 3, junto com os emails de RSVP) é **obrigatório** ligar um
SMTP próprio, porque sem ele o Supabase recusa enviar emails para os clientes. Plano previsto,
sem mensalidade:

1. comprar o domínio `rsvpstudio.app` (o Resend só envia a partir de um domínio verificado);
2. conta no **Resend** (plano gratuito) e verificar o domínio (registos DNS);
3. **Authentication → Emails → SMTP Settings**
   ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/smtp)): ligar o SMTP
   do Resend;
4. **Authentication → Emails → Templates**
   ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/templates)): colar os
   templates PT-PT (_Magic Link_ ← `supabase/templates/magic_link.html`, assunto
   `O seu acesso ao RSVP Studio`; _Invite user_ ← `supabase/templates/invite.html`, assunto
   `Foi convidado para o RSVP Studio`). A partir daí o email traz também o código de 6 dígitos;
5. **Authentication → Rate Limits**: subir o limite de emails por hora.

Depois do primeiro deploy da BD (merge para a `main`):

1. Criar o teu utilizador em **Authentication → Users → Add user → Create new user**
   ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/users)): o **email da tua
   conta Supabase** (ver acima), sem password, com _Auto Confirm User_ marcado. Se já o criaste
   antes do merge, não faz mal: a migration `*_backfill_profiles.sql` cria-lhe o perfil.
2. Promover a owner, numa destas formas:
   - no **SQL Editor**: `update public.profiles set role = 'owner' where email = '<o-teu-email>';`
     (o SQL Editor responde "Success. No rows returned", mesmo quando muda a linha; para
     confirmar: `select email, role from public.profiles where email = '<o-teu-email>';` deve
     mostrar `owner`);
   - ou localmente, com o `.env.local` a apontar para o projeto de produção:
     `pnpm owner:promote <o-teu-email>`.
3. Entrar em `https://lacrado-dusky.vercel.app/studio`: pede o acesso e carrega no link do email.

## Deploy (Vercel)

Previews automáticos por PR e produção a partir da branch `main`.

1. Na Vercel: **Add New… → Project → Import** o repositório `pmsc/lacrado`.
   O framework (Next.js) e o pnpm são detetados automaticamente.
2. Em **Settings → Environment Variables**, definir para _Production_ e _Preview_:
   - `NEXT_PUBLIC_SITE_URL` — por agora o URL que a Vercel atribui (ex.: `https://lacrado.vercel.app`)
   - `NEXT_PUBLIC_ROOT_DOMAIN` — `rsvpstudio.app`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     — do teu projeto Supabase
3. Em **Settings → Git**, confirmar que a _Production Branch_ é `main`.
4. Fazer merge do PR para `main` → a Vercel publica em produção. A página inicial deve
   mostrar **Supabase: ligado**, e `/api/health` deve devolver `{"app":"ok","supabase":"ok"}`.

Enquanto o domínio `rsvpstudio.app` não estiver comprado, os convites abrem em
`https://<projeto>.vercel.app/c/<slug>` (os URLs `*.vercel.app` não suportam subdomínios).
Quando o domínio existir: adicioná-lo ao projeto na Vercel com os nameservers da Vercel,
juntar o domínio wildcard `*.rsvpstudio.app`, e atualizar `NEXT_PUBLIC_SITE_URL` para
`https://rsvpstudio.app`.

> Há um único projeto Supabase (produção). Os previews da Vercel usam essa base de dados —
> ver "Ambientes" em `docs/ARCHITECTURE.md`.

## Estrutura

```
src/
  app/
    (marketing)/[locale]/   site de marketing (root layout própria)
    (sites)/sites/[slug]/[lang]/  página do convite (reescrita a partir do host; root layout própria)
    (admin)/sites/[slug]/admin/  admin do cliente (login + área do anfitrião)
    (studio)/studio/        backoffice (só owner)
    (auth)/auth/            login do Studio, /auth/confirm (link do email), /auth/signout
    api/health/             estado da app
    api/ics/ · api/og/      calendário (.ics) e imagem de partilha de cada convite
    api/export/             Excel/PDF das respostas · api/cron/digest: resumo diário
    global-not-found.tsx    404 global
  components/ui/            shadcn/ui
  components/brand/         selo e logótipo (direção de marca A, ver docs/brand/)
  features/
    blocks/                 16 blocos: schema do conteúdo, campos do editor, componentes, renderer
    themes/                 tokens → CSS variables, fontes (next/font), contraste
    events/                 leitura pública (cache), password do convite
    invite/                 página do convite (língua, abertura, password, estados)
    forms/                  campos dinâmicos → Zod, formulário (campos), respostas, Server Actions
    admin/                  área do anfitrião: dados, tabela, filtros/estatísticas, exportações
    notifications/          emails das respostas (convidado e anfitriões)
  i18n/                     configuração do next-intl
  lib/
    auth/                   sessão, guards, Server Actions de login
    email/                  envio (Resend / SMTP de teste) e layout dos emails
    anti-spam.ts            armadilha, tempo mínimo, limite por IP, Turnstile
    features.ts             feature flags por convite (pacote + extras)
    env/                    variáveis de ambiente validadas (client/server)
    supabase/               clientes Supabase (server, browser, proxy, admin)
    hosts.ts                resolução host → superfície
    reserved-slugs.ts       slugs proibidos
  proxy.ts                  "middleware" (renomeado no Next.js 16)
  styles/invite.css         CSS base dos convites
messages/{pt,en}.json       textos da interface
supabase/
  config.jsonc              Supabase local (Auth: sem sign-up, OTP de 6 dígitos)
  migrations/               schema + RLS + catálogo (fonte da verdade da BD)
  seed.sql                  dados de teste (só local/CI)
  templates/                emails do Auth em PT-PT
  tests/                    testes pgTAP de RLS
scripts/promote-owner.ts, scripts/lighthouse.mjs
public/demo/                ilustrações SVG próprias das demos
tests/{unit,integration,e2e}/
```
