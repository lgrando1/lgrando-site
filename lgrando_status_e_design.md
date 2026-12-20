# Status da Migração e Direção Visual — lgrando.com.br

## 1. Infraestrutura concluída (Cloudflare + Registro.br)
- **Domínio:** `lgrando.com.br` registrado no Registro.br e ativo na Cloudflare (plano Free).
- **Nameservers delegados:** `marissa.ns.cloudflare.com` e `will.ns.cloudflare.com`.
- **Hospedagem:** Cloudflare Workers com Static Assets (`Workers & Pages > lgrando-site`), integrado ao GitHub (não foi criado no Cloudflare Pages).
- **Domínio personalizado:** `lgrando.com.br` vinculado ao Worker `lgrando-site` via painel (`Settings > Domains & Routes > Add > Custom Domain`).
- **Redirecionamento `www` → raiz (testado e funcionando):**
  - DNS: tipo `A`, nome `www`, IPv4 `192.0.2.0`, proxy ativado (`Proxied`).
  - Redirect Rule: `Request URL` = `http*://www.*`, `Target URL` = `https://${2}`, status `301`, `Preserve query string` ativado.

## 2. Repositório e ambiente atual
- **Destino (escrita):** `/home/leonardogrando/Documentos/Git/lgrando-site` (`lgrando1/lgrando-site`, branch `main`, envio via SSH).
- **Origem legado (somente leitura):** `/home/leonardogrando/Documentos/Git/WebsiteOCT2022`.
- **Build Cloudflare (17/12/2026):** `nodejs@24.22.1`, `npm@10.9.2`, status `Ready`, 5 páginas geradas (`/index.html`, `/projetos/index.html`, `/partials/todos/index.html`, `/partials/pesquisa/index.html`, `/partials/ensino/index.html`).
- **Stack:** Astro (`output: "static"` → `dist/`), Tailwind CSS v4, HTMX local (`public/js/htmx.min.js`, `hx-boost="true"`).
- **`wrangler.jsonc`:** `name: "lgrando-site"`, `compatibility_date: "2026-12-16"`, `assets: { "directory": "./dist", "not_found_handling": "404-page" }`.

## 3. Pausado para retomar depois
- **Email Routing (`contato@lgrando.com.br`):** erro `Existing non-Cloudflare MX records conflict with Email Routing. Remove or update them and try again.` — pendente limpar registros `MX` externos em `DNS > Records`, conferir `TXT` `v=spf1` e concluir onboarding em `Compute > Email Service > Email Routing`.
- **Ajustes opcionais:** instalar `wrangler` como `devDependency` e desativar `*.workers.dev` (`"workers_dev": false` no `wrangler.jsonc`).

## 4. Direção visual aprovada — Jornal / Folheto Acadêmico
- **Estilo:** aspecto humano, editorial e impresso em papel (sem cara de template de IA).
- **Paleta (`@theme` em `src/styles/global.css`):**
  - `--color-papel: #f4efe6` (fundo marfim/algodão)
  - `--color-papel-ficha: #eae2d3` (recortes/notas)
  - `--color-tinta: #23201c` (carvão quente)
  - `--color-tinta-suave: #5c544b` (secundário)
  - `--color-linha: #cfc5b4` (fios finos)
  - `--color-caneta: #2b4c65` (azul caneta-tinteiro)
  - `--color-terracota: #9e3f24` (destaque discreto)
- **Tipografia:** `Fraunces` (títulos), `Newsreader` (corpo) e `IBM Plex Mono` (datas, códigos e rótulos).
- **Layout:** masthead centralizado entre linhas duplas (`border-y-2 border-double`), colunas com fios finos de 1px, cantos retos (`rounded-none`), textura sutil de papel via `body::before` (`feTurbulence` dessaturado, baixa opacidade, `z-index: -1`) e ilustrações técnicas simples em traço preto quando couber.
- **Proibido:** modo escuro (`slate-950`, `#000`), branco clínico (`#fff`), Bento Grid, glassmorphism (`backdrop-blur`), gradientes, neon, badges em pílula coloridos, sombras difusas e `rounded-xl`/`rounded-2xl`.

## 5. Decisões de escopo da migração
1. **Idioma:** interface, navegação, Home, `/cv/`, Publicações e Eventos em **US English**; posts originais em português ficam em **PT-BR** (`lang="pt-BR"`, etiqueta discreta `[PT]`/`[EN]`).
2. **Posts (`/post/...`):** manter posts técnicos e tutoriais de aula antigos que geram acesso — fazer triagem de todos os posts encontrados em `WebsiteOCT2022` antes de migrar.
3. **Cursos (`/cursos` / `/courses`):** pular nesta primeira migração (remover o link quebrado do menu).
4. **Prioridades:** Publications, Events/Talks e CV completo (`/cv/`).
5. **About & Links (na Home):** Linktree editorial com Email, Lattes (`1278197446520776`), ORCID (`0000-0002-0448-209X`), LinkedIn (`linkedin.com/in/lgrando123`), GitHub (`github.com/lgrando1`), YouTube (`@lgrando1`), Telegram (`t.me/s/simulacao`) e Mastodon (`@profdrlgrando`) — confirmar URLs exatos na origem.
6. **Contato e URLs:** centralizar `lgrando@gmail.com` em `src/data/site.ts` (troca fácil para `contato@lgrando.com.br` depois); preservar URLs antigas (`/post/<slug>/`, `/publication/<slug>/`, `/event/<slug>/`, `/talk/<slug>/`, `/cv/`), compatíveis com `auto-trailing-slash`.
7. **Dados desatualizados:** remover vínculo atual com o UNASP e marcar como `[CONFIRM]` o que precisar atualizar para 2026.
