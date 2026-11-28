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

| Host / caminho                                    | Resultado                                      |
| ------------------------------------------------- | ---------------------------------------------- |
| `lacrado.pt`, `www.`, `*.vercel.app`, `localhost` | site principal (marketing, `/studio`, `/auth`) |
| … + `/c/<slug>/…`                                 | rewrite para `/sites/<slug>/…`                 |
| `<slug>.lacrado.pt`, `<slug>.localhost:3000`      | rewrite para `/sites/<slug>/…`                 |
| subdomínio reservado/inválido/multinível          | 404                                            |
| `/sites/…` pedido diretamente                     | 404                                            |
| `/api/*`, `/auth/confirm`, `/auth/signout`        | servidos em qualquer host                      |
| outro host                                        | domínio personalizado (Fase 6; por agora 404)  |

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
