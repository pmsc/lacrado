# Lacrado

Plataforma de convites digitais (one-page sites partilháveis por URL), no modelo
_done-for-you_: o dono da plataforma cria os convites num backoffice privado (Studio) e
cada cliente recebe o link do convite e acesso a uma área onde gere as respostas.

- Especificação completa: [`PROMPT-plataforma-convites.md`](./PROMPT-plataforma-convites.md)
- Decisões técnicas: [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md)

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript estrito · Tailwind CSS v4 ·
shadcn/ui · Supabase (Postgres, Auth, Storage, RLS) · next-intl · Zod · Vitest · Playwright ·
Vercel.

## Estado

| Fase                         | Estado       |
| ---------------------------- | ------------ |
| 0 — Fundação                 | ✅ concluída |
| 1 — Dados, auth e permissões | por fazer    |
| 2 — Motor de convites        | por fazer    |
| 3 — Formulários e admin      | por fazer    |
| 4 — Studio                   | por fazer    |
| 5 — Site de marketing        | por fazer    |
| 6 — Domínios personalizados  | por fazer    |
| 7 — Extras                   | por fazer    |

## Requisitos

- Node.js 24 LTS (ver `.nvmrc`; funciona a partir do 22)
- pnpm 10 (`corepack enable` ativa a versão fixada em `package.json`)
- A partir da Fase 1: Docker + [Supabase CLI](https://supabase.com/docs/guides/local-development)
  para correr o Supabase localmente

## Setup local

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

Preencher `.env.local` (ver a tabela abaixo) e arrancar:

```bash
pnpm dev
```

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

| Variável                                                  | Obrigatória | Onde se obtém / notas                                                         |
| --------------------------------------------------------- | ----------- | ----------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                                    | sim         | URL público do site, sem barra final                                          |
| `NEXT_PUBLIC_ROOT_DOMAIN`                                 | sim         | Domínio dos convites, só o host (`lacrado.pt`; em dev `localhost:3000`)       |
| `NEXT_PUBLIC_SUPABASE_URL`                                | sim         | Supabase → Project Settings → API                                             |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                           | sim         | Supabase → API Keys → _Publishable key_ (ou a _anon key_ em projetos antigos) |
| `SUPABASE_SERVICE_ROLE_KEY`                               | sim         | Supabase → API Keys → _Secret key_ (ou _service_role_). **Só servidor**       |
| `RESEND_API_KEY`, `EMAIL_FROM`                            | Fase 3      | Resend                                                                        |
| `OWNER_EMAIL`                                             | Fase 3      | O teu email (leads e alertas)                                                 |
| `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` | Fase 6      | Vercel → Account Settings → Tokens; Project Settings                          |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`              | Fase 3      | Cloudflare Turnstile                                                          |

## Scripts

| Comando          | O que faz                                            |
| ---------------- | ---------------------------------------------------- |
| `pnpm dev`       | Servidor de desenvolvimento (Turbopack)              |
| `pnpm build`     | Build de produção                                    |
| `pnpm start`     | Servir o build de produção                           |
| `pnpm lint`      | ESLint (zero avisos)                                 |
| `pnpm typecheck` | Gera os tipos das rotas e corre o `tsc`              |
| `pnpm format`    | Prettier (escreve) · `pnpm format:check` só verifica |
| `pnpm test`      | Testes unitários (Vitest)                            |
| `pnpm test:e2e`  | Testes e2e (Playwright) — exige `pnpm build` antes   |

Na primeira vez, instalar o browser do Playwright:

```bash
pnpm exec playwright install chromium
```

## CI

`.github/workflows/ci.yml` corre em cada PR e em cada push para `main`: formatação → lint →
typecheck → testes unitários → build → testes e2e. Usa valores fictícios para as variáveis
de ambiente (não precisa de secrets nesta fase).

## Deploy (Vercel)

Previews automáticos por PR e produção a partir da branch `main`.

1. Na Vercel: **Add New… → Project → Import** o repositório `pmsc/lacrado`.
   O framework (Next.js) e o pnpm são detetados automaticamente.
2. Em **Settings → Environment Variables**, definir para _Production_ e _Preview_:
   - `NEXT_PUBLIC_SITE_URL` — por agora o URL que a Vercel atribui (ex.: `https://lacrado.vercel.app`)
   - `NEXT_PUBLIC_ROOT_DOMAIN` — `lacrado.pt`
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
     — do teu projeto Supabase
3. Em **Settings → Git**, confirmar que a _Production Branch_ é `main`.
4. Fazer merge do PR para `main` → a Vercel publica em produção. A página inicial deve
   mostrar **Supabase: ligado**, e `/api/health` deve devolver `{"app":"ok","supabase":"ok"}`.

Enquanto o domínio `lacrado.pt` não estiver comprado, os convites abrem em
`https://<projeto>.vercel.app/c/<slug>` (os URLs `*.vercel.app` não suportam subdomínios).
Quando o domínio existir: adicioná-lo ao projeto na Vercel com os nameservers da Vercel,
juntar o domínio wildcard `*.lacrado.pt`, e atualizar `NEXT_PUBLIC_SITE_URL` para
`https://lacrado.pt`.

> Há um único projeto Supabase (produção). Os previews da Vercel usam essa base de dados —
> ver "Ambientes" em `docs/ARCHITECTURE.md`.

## Estrutura

```
src/
  app/
    (marketing)/[locale]/   site de marketing (root layout própria)
    (sites)/sites/[slug]/   página do convite (reescrita a partir do host; root layout própria)
    api/health/             estado da app
    global-not-found.tsx    404 global
  components/ui/            shadcn/ui
  i18n/                     configuração do next-intl
  lib/
    env/                    variáveis de ambiente validadas (client/server)
    supabase/               clientes Supabase (server, browser, proxy, admin)
    hosts.ts                resolução host → superfície
    reserved-slugs.ts       slugs proibidos
  proxy.ts                  "middleware" (renomeado no Next.js 16)
  styles/invite.css         CSS base dos convites
messages/{pt,en}.json       textos da interface
tests/{unit,e2e}/
```
