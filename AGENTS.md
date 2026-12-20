# Regras do Projeto — lgrando.com.br

## Escopo e segurança
- Pasta de origem (SOMENTE LEITURA): `/home/leonardogrando/Documentos/Git/WebsiteOCT2022` (site legado Hugo/Wowchemy).
  - NUNCA editar, criar, mover, renomear ou apagar arquivos nessa pasta.
- Pasta de destino: `/home/leonardogrando/Documentos/Git/lgrando-site` (Astro estático + Tailwind CSS v4 + HTMX).
- Não executar `git push` nem alterar configurações de DNS/Cloudflare sem aprovação explícita.

## Arquitetura técnica obrigatória
- Manter Astro em modo estático (`output: "static"`). NÃO instalar `@astrojs/cloudflare` nem configurar SSR.
- Preservar `wrangler.jsonc` (`assets.directory: "./dist"`, `not_found_handling: "404-page"`).
- Manter HTMX servido localmente via `public/js/htmx.min.js`, com `hx-boost="true"` no `<body>`.
- Em todas as chamadas `hx-get` para rotas geradas estaticamente (como `/partials/pesquisa/`), usar barra final (`/`) para evitar redirecionamento `308` em produção.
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
  - Linguagem: interface, navegação, Home, `/cv/`, Publicações e Eventos em inglês americano (US English), primeira pessoa, direta e acadêmica sem jargão de marketing; posts originais em português permanecem em PT-BR (`lang="pt-BR"`, etiqueta discreta `[PT]`/`[EN]`).
- ESTRITAMENTE PROIBIDO:
  - Modo escuro / fundo preto (`slate-950`, `#000`) ou branco clínico (`#FFF`).
  - Bento Grid, cards arredondados (`rounded-xl`, `rounded-2xl`).
  - Glassmorphism (`backdrop-blur`), gradientes, neon, badges em pílula coloridos ou brilho/glow.
