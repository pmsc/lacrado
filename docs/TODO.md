# RSVP Studio — o que falta fazer

Lista viva de tudo o que ficou por fazer ou por decidir. Marca com `[x]` o que estiver feito e
acrescenta tarefas novas onde fizer sentido (ou na secção **Ideias e tarefas para depois**, no fim).

Legenda: 🔴 necessário antes de ter clientes reais · 🟡 opcional/recomendado · 🧩 funcionalidade
prevista · 🔧 melhoria técnica · 💶 custo.

---

## 🔴 Antes de ter clientes reais

### Nova marca: RSVP Studio (antes "Lacrado")

- [ ] **Validar a marca:** "RSVP Studio" é muito descritivo, por isso o registo pode ser
      recusado ou fraco. Pesquisar no INPI e no EUIPO (classes 35, 41, 42) antes de investir em
      logótipo e domínio.
- [ ] (Opcional) Renomear o repositório GitHub (`pmsc/lacrado`) e o projeto da Vercel
      (`lacrado-dusky.vercel.app`). Depois, atualizar os Redirect URLs do Supabase e o
      `db-deploy.yml`.
- [ ] Rever os textos novos (tom "RSVP"): página inicial, confirmação ("RSVP enviado."), emails.
- [ ] Logótipo definitivo: hoje é o selo de cera com um "R" (provisório, feito em código).

### Domínio

- [ ] **Comprar `rsvpstudio.app`** 💶 — pode ser na própria Vercel (Domains → Buy) ou noutro
      registrar. Em 2026-12-04 não aparecia registado (RDAP); `rsvpstudio.com` e `rsvp.studio`
      já têm dono. Os `.app` só funcionam com HTTPS (a Vercel trata disso).
- [ ] **Vercel → Settings → Domains:** adicionar `rsvpstudio.app`, `www.rsvpstudio.app` e o wildcard
      `*.rsvpstudio.app` (os convites ficam em `slug.rsvpstudio.app`). O wildcard exige os nameservers da
      Vercel no domínio (a Vercel mostra as instruções).
- [ ] **Vercel → Environment Variables (Production):** `NEXT_PUBLIC_SITE_URL=https://rsvpstudio.app` e
      `NEXT_PUBLIC_ROOT_DOMAIN=rsvpstudio.app`; fazer redeploy.
- [ ] **Supabase → Authentication → URL Configuration:** _Site URL_ `https://rsvpstudio.app` e, em
      _Redirect URLs_, juntar `https://rsvpstudio.app/**` e `https://*.rsvpstudio.app/**`
      ([abrir](https://supabase.com/dashboard/project/jwmxwiihajrhbujeilgi/auth/url-configuration)).
- [ ] Verificar no log do workflow "Deploy da BD" (passo "Configuração do Auth") que os URLs
      novos aparecem sem avisos.

### Emails (Resend — plano gratuito: 3 000 emails/mês, 100/dia)

- [ ] Criar conta em [resend.com](https://resend.com) e adicionar o domínio `rsvpstudio.app`.
- [ ] Criar os registos DNS que o Resend indica (SPF, DKIM e, recomendado, DMARC) e esperar
      pela verificação.
- [ ] Criar uma API key (permissão _Sending access_).
- [ ] **Vercel:** `RESEND_API_KEY` e `EMAIL_FROM` (ex.: `RSVP Studio <convites@rsvpstudio.app>`). A partir
      daí saem os emails da app: confirmação ao convidado, aviso ao anfitrião e resumo diário.
- [ ] Enviar uma resposta de teste num convite e confirmar que os dois emails chegam (e não vão
      para o spam).

### Emails de login (Supabase Auth)

> Sem SMTP próprio, o Supabase só envia emails de login a **membros da equipa da organização
> Supabase** e no máximo **2 por hora**. Os clientes (anfitriões) não conseguiriam entrar no admin.

- [ ] **Supabase → Authentication → Emails → SMTP Settings:** ativar _Custom SMTP_ com o Resend
      (host `smtp.resend.com`, porta `465`, utilizador `resend`, password = API key do Resend,
      remetente `convites@rsvpstudio.app`).
- [ ] Subir o limite em **Authentication → Rate Limits** (emails por hora) para um valor razoável.
- [ ] Colar os templates em PT-PT (Authentication → Emails → Templates):
  - [ ] _Magic Link_ ← `supabase/templates/magic_link.html` (assunto: "O seu acesso ao RSVP Studio")
  - [ ] _Invite user_ ← `supabase/templates/invite.html` (assunto: "Foi convidado para o RSVP Studio")
- [ ] Testar o login de um cliente (não-membro da equipa) com o código de 6 dígitos.

### Textos legais e preços

- [ ] **Política de privacidade definitiva** — hoje é um texto PLACEHOLDER em `/privacidade`
      (mensagens `privacy` em `messages/pt.json` e `messages/en.json`). Rever com um jurista:
      responsáveis (anfitriões) vs. subcontratante (RSVP Studio), bases legais, prazos, direitos,
      contacto do responsável e da CNPD.
- [ ] **Termos e condições** do serviço (para os clientes) — hoje é um texto PLACEHOLDER em
      `/termos` (mensagens `site.legal.terms`).
- [ ] **Política de cookies** — PLACEHOLDER em `/cookies` (`site.legal.cookies`). Hoje só há
      cookies técnicos (sessão, língua, acesso a convites com password); confirmar antes de
      ativar analytics.
- [ ] Confirmar o texto do consentimento do pedido de proposta ("Aceito que o RSVP Studio use
      estes dados…").
- [ ] **Preços reais dos pacotes** — hoje `PLACEHOLDER` na tabela `packages` (`price_cents`,
      `price_label`). Mudam-se numa migration nova ou no Studio (Fase 4). Definir também o preço
      dos extras avulsos (língua extra, ronda de revisão, save-the-date, domínio próprio, extensão).
- [ ] Rever o texto do consentimento do RSVP ("Aceito que os anfitriões guardem estes dados…").

### RGPD (organização)

- [ ] Assinar/aceitar os acordos de tratamento de dados (DPA) dos subcontratantes: Supabase,
      Vercel, Resend e (se usado) Cloudflare.
- [ ] Escolher a região dos dados (o projeto Supabase está numa região da UE? confirmar).
- [ ] Registo das atividades de tratamento (documento interno).
- [ ] Decidir o contacto para pedidos dos titulares (email `privacidade@rsvpstudio.app`?).

---

## 🟡 Configuração opcional / recomendada

- [ ] **Cloudflare Turnstile** (anti-spam do RSVP, gratuito): Cloudflare → Turnstile → _Add
      widget_ com os hostnames `lacrado-dusky.vercel.app` (e depois `rsvpstudio.app`,
      `*.rsvpstudio.app`), modo _Managed_. Na Vercel: `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY`.
      Sem elas o RSVP já tem campo-armadilha, tempo mínimo e limite por IP.
- [ ] **Tarefas diárias:** `CRON_SECRET` na Vercel (`openssl rand -base64 32`). Uma só tarefa
      em `vercel.json` (`/api/cron/daily`, 08:00 UTC) corre: resumo aos anfitriões, domínios
      (verificação e alertas de renovação), lembretes aos convidados e retenção RGPD. Sem a
      variável, nada disto corre.
- [ ] **`SITE_COOKIE_SECRET`** na Vercel (≥ 32 caracteres): chave própria dos cookies dos
      convites com password. Sem ela é derivada da chave secreta do Supabase (funciona, mas
      rodar a chave do Supabase invalidaria esses acessos).
- [ ] **`OWNER_EMAIL`** na Vercel — destino dos pedidos de proposta (leads) do site. Sem ela,
      os pedidos ficam só no Studio (`/studio/pedidos`).
- [ ] **Turnstile também no site:** o mesmo widget protege o formulário `/contacto`.
- [ ] **Projeto Supabase de staging** (grátis) para os previews da Vercel não usarem a BD de
      produção. Só exige variáveis diferentes no ambiente _Preview_ da Vercel e um segundo
      `SUPABASE_PROJECT_REF` no deploy.
- [ ] Ativar o **Vercel Analytics / Speed Insights** (opcional) para medir os convites reais.
- [ ] Ativar **backups/PITR** no Supabase quando houver dados reais (planos pagos 💶).

---

## 🧩 Funcionalidades previstas na especificação

### Fase 4 — Studio (concluída)

- [x] Assistente de criação com pré-visualização ao vivo
- [x] Upload de imagens
- [x] Gestão de clientes (convidar, associar a convites)
- [x] Restantes tipos de evento e temas (Noivado, Batizado, Churrasco, Workshop, Corporativo)
- [x] Editor de tipo personalizado e de tema personalizado
- [x] Aceitação: criar um convite de Workshop do zero, sem código, e publicá-lo (e2e)
- [ ] **Validar em produção:** entrar em `/studio` com o email da conta Supabase, criar um
      convite de teste e convidar-se a si próprio como cliente (outro email) pelo link
- [ ] Ainda no Studio (melhorias): registo das rondas de revisão (`event_revisions`),
      apagar/arquivar convites em lote, notas internas (`event_internal.notes`), preços dos
      pacotes editáveis, galeria com reordenação por arrastar

### Fase 5 — Site de marketing (concluída)

- [x] Todas as páginas (início, como funciona, temas, pacotes, contacto), com a direção A, em PT e EN
- [x] Demos ao vivo (os 7 convites `demo-*`)
- [x] Pacotes: cartões, comparação e extras. **Preços ainda PLACEHOLDER** (ver acima)
- [x] Pedido de proposta (leads) com anti-spam, email ao owner e lista em `/studio/pedidos`
- [x] Páginas legais (privacidade, termos, cookies), **com textos PLACEHOLDER** (ver acima)
- [x] SEO: metadados, canonical/hreflang, imagem OG, `robots.txt` por host, `sitemap.xml`
- [ ] **Validar em produção:** enviar um pedido em `/contacto` e vê-lo em `/studio/pedidos`
      (o email ao owner só sai com `OWNER_EMAIL` e o Resend ligados)
- [ ] Rever os textos do site (tom, promessas) e as traduções EN
- [ ] Fotografias/ilustrações próprias para o site (hoje só há ilustrações em CSS/SVG)
- [ ] Quando houver domínio: confirmar no Google Search Console o `sitemap.xml`

### Fase 6 — Domínios personalizados (concluída — falta a aceitação real)

- [x] Integração com a Vercel Domains API, testada contra um mock (`tests/mock-vercel/`)
- [x] UI no Studio: estado do domínio, registos DNS, verificação, datas de compra/renovação
      e alertas (painel, `/studio/dominios` e email diário)
- [x] Proxy por host (domínio próprio → convite, com cache), `www` → apex e `/admin` →
      endereço da plataforma
- [ ] **Aceitação real (com SSL) — quando houver um domínio de teste:**
  1. Na Vercel → Account Settings → Tokens, criar um token (âmbito: a equipa do projeto).
  2. Na Vercel → Environment Variables (Production): `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`
     (Project → Settings → General) e `VERCEL_TEAM_ID` (se o projeto for de uma equipa);
     fazer redeploy. (Sem token também dá: adicionar o domínio à mão em Project → Settings →
     Domains e usar "Marcar como ativo" no Studio.)
  3. No Studio, num convite publicado → separador **Domínio** → adicionar o domínio de teste
     (ex.: `convite.<o-teu-dominio>`).
  4. No registrar, criar os registos DNS que o Studio mostra (CNAME para um subdomínio, A
     para um domínio principal, e o TXT se aparecer).
  5. Esperar a propagação, carregar em **Verificar agora** → **Ativo**.
  6. Abrir `https://<domínio>`: o convite abre com cadeado (SSL da Vercel). Testar também
     `www` → apex, se for um domínio principal.
- [ ] Domínios `.pt` dos clientes são comprados fora da Vercel (ex.: PTisp, Amen); outras
      extensões podem ser compradas na própria Vercel. Registar sempre a compra no Studio.

### Fase 7 — Extras (em revisão)

- [x] Links pessoais por convidado e lista de convidados, com "sem resposta" no resumo
- [x] Importar convidados (CSV) e grupos (Exclusivo)
- [x] Saber quem abriu o convite; analytics simples por convite (visitas por dia, taxa de
      resposta)
- [x] Lembretes por email antes do prazo do RSVP (automáticos + "Enviar agora")
- [x] Galeria pós-evento (anfitriões no `/admin` e owner no Studio; secção "Memórias")
- [x] **Job RGPD:** anonimização depois de `events.data_retention_until` (tarefa diária)
- [ ] **Validar em produção:** num convite Premium/Exclusivo, adicionar-se como convidado,
      abrir o link pessoal noutro browser, responder e ver o estado no `/admin`
- [ ] Os lembretes só saem com emails ligados (Resend) e `CRON_SECRET` (ver acima)
- [ ] Texto legal: mencionar a contagem de visitas (agregada, sem cookies) e a abertura do
      convite pelos convidados com link pessoal (dados vistos pelos anfitriões)
- [ ] Rever o prazo de retenção (hoje = período online do pacote) antes de ativar com dados
      reais: depois dele os dados pessoais são apagados sem volta
- [ ] Save-the-date e música (extras do Exclusivo) — deixados para depois, por decisão
- [ ] Ideias: o link pessoal permitir também alterar a resposta; exportar a lista de
      convidados; mensagens de WhatsApp em massa (hoje é um a um)

---

## 🔧 Melhorias técnicas conhecidas

- [ ] Rate limit partilhado entre instâncias (ex.: Upstash Redis, plano gratuito) em vez de
      memória por instância (`src/lib/rate-limit.ts`).
- [ ] Aviso ao anfitrião com assunto próprio quando a resposta é **alterada** (hoje diz
      "Nova resposta").
- [ ] PDF das respostas com as fontes do tema (hoje usa Helvetica/Times, sem downloads).
- [ ] Admin do anfitrião em inglês (as mensagens EN já existem; a interface está fixa em PT).
- [ ] GitHub Actions: atualizar `pnpm/action-setup` (aviso de Node 20 obsoleto nos logs).
- [ ] Rever as traduções EN e o tom dos textos (PT-PT) de toda a app.
- [ ] Ilustrações/fotografias próprias para os temas e imagens de pré-visualização dos temas
      (`themes.preview_image_path`).
- [ ] Temas personalizados (`is_custom`) não são legíveis pelo anfitrião (RLS): o PDF do
      admin usa então as cores de recurso. Expor só os tokens do tema do seu convite.
- [ ] Imagens carregadas no Studio: limpar ficheiros órfãos do Storage (quando se troca ou
      remove uma imagem) e gerar variantes otimizadas.
- [ ] O CSS das fontes dos convites inclui as 15 famílias (só as usadas são descarregadas);
      se o Lighthouse descer, gerar o CSS das fontes por tema.
- [ ] Mostrar "Já não há vagas" no convite antes de o convidado responder (hoje só aparece ao
      enviar, para a página continuar em cache).

---

## 📝 Decisões em aberto

- [ ] Nome/endereço de remetente dos emails (`convites@`? `ola@`?).
- [ ] Período de retenção exato por pacote (hoje = período online: 3 / 12 / 24 meses).
- [ ] Quem é o "responsável pelo tratamento" nos convites (os anfitriões) e como isso aparece
      no texto legal.

---

## 💡 Ideias e tarefas para depois

<!-- Acrescenta aqui o que for surgindo. -->

- [ ] Comprar domínios pela Vercel a partir do Studio (Vercel Registrar API), para as
      extensões que a Vercel vende.
- [ ] Nos emails de pedido de proposta, mostrar o nome do tipo de evento e do pacote (hoje
      vai o identificador, ex.: `casamento`, `premium`).
- [ ] …
