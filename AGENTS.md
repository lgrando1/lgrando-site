# Regras do Projeto — lgrando.com.br

## Escopo e segurança
- Pasta de origem (SOMENTE LEITURA): `/home/leonardogrando/Documentos/Git/WebsiteOCT2022` (site legado Hugo/Wowchemy).
  - NUNCA editar, criar, mover, renomear ou apagar arquivos nessa pasta.
- Pasta de destino: `/home/leonardogrando/Documentos/Git/lgrando-site` (Astro estático + Tailwind CSS v4 + HTMX).
- NUNCA executar `git commit`, `git push`, alterar `.gitignore` ou mexer em configurações de DNS/Cloudflare sem aprovação explícita.
- NUNCA solicitar, ler, exibir ou gravar credenciais, arquivos `.env`, strings de conexão do Neon ou chaves de API do Intervals.icu.
- Pedir confirmação manual antes de instalar dependências, executar comandos destrutivos no terminal ou fazer requisições externas.
- Arquivos temporários de trabalho (referências, planos, revisões e relatórios dos agentes) devem ficar exclusivamente em `tmp/` (pasta ignorada pelo Git).

## Arquitetura técnica obrigatória
- Manter Astro em modo estático (`output: "static"`). NÃO instalar `@astrojs/cloudflare` nem configurar SSR.
- Preservar `wrangler.jsonc` (`assets.directory: "./dist"`, `not_found_handling: "404-page"`).
- Manter HTMX servido localmente via `public/js/htmx.min.js`, com `hx-boost="true"` no `<body>`.
- Em todas as chamadas `hx-get` para rotas geradas estaticamente (como `/partials/pesquisa/`), usar barra final (`/`) para evitar redirecionamento `308` em produção.
- Para scripts client-side (ex.: gráficos interativos), garantir inicialização compatível com `hx-boost="true"` (escutando carregamento inicial e eventos de navegação do HTMX, sem duplicar instâncias).
- Para coleções em Markdown migradas do Hugo, usar Content Collections (`src/content.config.ts`) com `glob()` de `astro/loaders` e validação Zod (`z` de `astro/zod`), normalizando o frontmatter antigo e convertendo ou removendo shortcodes do Hugo (que não funcionam nativamente no Markdown padrão do Astro).

## Direção visual obrigatória: Jornal / Folheto Acadêmico
- Aspecto humano, editorial e impresso em papel — nunca estética genérica de IA.
- Paleta (Tailwind CSS v4 `@theme` em `src/styles/global.css`):
  - Fundo papel marfim/algodão: `#F4EFE6` (`--color-papel`)
  - Papel secundário (notas/recortes): `#EAE2D3` (`--color-papel-ficha`)
  - Tinta carvão quente: `#23201C` (`--color-tinta`)
  - Tinta secundária: `#5C544B` (`--color-tinta-suave`)
  - Fios/linhas finas: `#CFC5B4` (`--color-linha`)
  - Destaque azul caneta-tinteiro: `#2B4C65` (`--color-caneta`)
  - Destaque secundário terracota (uso discreto): `#9E3F24` (`--color-terracota`)
- Tipografia (Google Fonts carregadas antes de `@import "tailwindcss";`):
  - Títulos: `Fraunces` (`--font-display`)
  - Corpo de leitura: `Newsreader` (`--font-serif`)
  - Metadados, datas, códigos e rótulos curtos: `IBM Plex Mono` (`--font-mono`)
- Layout e acabamento:
  - Cabeçalho (masthead) centralizado entre linhas horizontais duplas (`border-y-2 border-double`).
  - Divisórias em fios finos de 1px verticais e horizontais separando colunas de leitura.
  - Cantos retos (`rounded-none`), sem sombras borradas, amplo respiro e hierarquia tipográfica forte.
  - Granulado sutil de papel via `body::before` com filtro SVG `feTurbulence` dessaturado em baixa opacidade e `z-index: -1`.
  - Ilustrações técnicas simples em traço monocromático (SVG em linha preta), quando fizer sentido.
  - Linguagem: interface, navegação, Home, `/cv/`, Publicações e Eventos em inglês americano (US English), primeira pessoa, direta e acadêmica sem jargão de marketing; posts e páginas originais em português permanecem em PT-BR (`lang="pt-BR"`, etiqueta discreta `[PT]`/`[EN]`).
- ESTRITAMENTE PROIBIDO:
  - Modo escuro / fundo preto (`slate-950`, `#000`, `plotly_dark`) ou branco clínico (`#FFF`).
  - Bento Grid, cards arredondados (`rounded-xl`, `rounded-2xl`).
  - Glassmorphism (`backdrop-blur`), gradientes, neon, badges em pílula coloridos ou brilho/glow.

## Fluxo de Trabalho Multiagente (Quarteto)
O desenvolvimento de novas funcionalidades segue 4 papéis sequenciais (1 chat limpo por papel), sem pular etapas:

1. **Ideador (Arquitetura e Contrato):**
   - Inspeciona o repositório e referências em `tmp/` sem alterar código de produção.
   - Define arquitetura, contrato de dados e estrutura da página em `tmp/plano-<feature>.md`.
   - Proibido inventar rotas, componentes ou classes fora do padrão existente no projeto.
2. **Crítico (Auditoria e Especificação):**
   - Revisa `tmp/plano-<feature>.md` buscando bugs de lógica, casos de borda, falhas de segurança, incompatibilidades com `hx-boost` ou violações da direção visual editorial.
   - Documenta correções obrigatórias e aprova a especificação final em `tmp/revisao-critico.md` sem escrever código de produção.
3. **Programador (Implementação com Mock):**
   - Implementa estritamente o que foi aprovado em `tmp/revisao-critico.md`.
   - Desenvolve sobre dados **mockados** realistas (nunca dados reais ou credenciais).
   - Lista ao final todos os arquivos criados ou modificados.
4. **Testador (Validação e Qualidade):**
   - Executa `npm run build` (Astro), checagem de sintaxe de scripts auxiliares (Python/YAML), auditoria de segredos hardcoded e inspeção visual em desktop e mobile.
   - Registra resultados e eventuais ajustes em `tmp/relatorio-testes.md`.

## Subsistema: Dashboard Leo-Tracker (`/leo-tracker/`)
- **Pipeline estático:** `Neon (PostgreSQL) + Intervals.icu` → `scripts/update_leo_tracker.py` → GitHub Actions (`.github/workflows/update-leo-tracker.yml`) → `src/data/leo-tracker.json` → `src/pages/leo-tracker.astro`.
- **Segredos no GitHub Actions:** ler exclusivamente via `os.environ` (`NEON_DATABASE_URL`, `INTERVALS_ATHLETE_ID`, `INTERVALS_API_KEY`). Nunca expor no frontend.
- **Automação resiliente:** o workflow deve incluir `workflow_dispatch`, bloco `concurrency` (`cancel-in-progress: false`) e `git pull --rebase origin main` antes do `push`.
- **Regras de dados obrigatórias:**
  - Histórico do Intervals.icu com data fixa a partir de `2026-05-01` (início do ciclismo), nunca janela móvel curta que corte dados antigos.
  - KPI de cintura deve usar sempre o último valor válido não nulo (`last non-null`), nunca zerar quando a semana atual estiver em andamento.
  - Exibir aviso editorial quando a última semana ainda estiver em curso.
- **Visualização de dados editorial:** gráficos devem usar fundo transparente ou `#F4EFE6`/`#EAE2D3`, tipografia `IBM Plex Mono` nos eixos, fios `#CFC5B4` na grade e séries nas cores da paleta (`#23201C`, `#2B4C65`, `#9E3F24`, `#5C544B`), com espaçamento automático no eixo X e controle de zoom/período — nunca `plotly_dark`, neon ou cards arredondados.
