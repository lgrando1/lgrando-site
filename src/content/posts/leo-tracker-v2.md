---
title: 'Do Streamlit adormecido ao Astro estático: migrando o Leo-Tracker com um quarteto de agentes'
slug: leo-tracker-v2
date: '2026-12-31'
lang: pt-BR
kind: technical-note
math: false
featured: false
summary: Um ano depois do primeiro post do Leo-Tracker, migrei meu dashboard fisiológico e de ciclismo (Neon + Intervals.icu) para um pipeline estático no GitHub Actions usando orquestração multiagente, AGENTS.md e MEMORY.md.
tags:
- astro
- python
- github-actions
- echarts
- agentes-ia
- intervals-icu
- engenharia-de-software
---

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/tldr.png" alt="Infográfico TL;DR comparando o antes no Streamlit e o depois no Astro estático" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Resumo visual (TL;DR): do painel em Streamlit adormecido ao dashboard estático em Astro com 4 agentes e ETL em Python puro.</figcaption>
</figure>

Há exatamente um ano, publiquei o [primeiro post sobre o Leo-Tracker](/post/leotracker/), documentando como eu cruzava dados nutricionais e antropométricos em um banco PostgreSQL no Neon. Em maio de 2026, o projeto ganhou uma segunda dimensão: comecei a pedalar com frequência e integrei a telemetria do **Intervals.icu** — uma plataforma aberta e gratuita para métricas avançadas de carga de treino (`CTL`, `ATL`, `TSB` e `TSS`) via API REST simples.

O problema não estava nos dados, mas na vitrine. O painel rodava no Streamlit Community Cloud e acumulava três incômodos difíceis de ignorar:

1. **Hibernação constante:** quem abria o link dava de cara com a tela do aplicativo dormindo por inatividade e precisava esperar o container subir.
2. **Desalinhamento visual:** o dashboard usava `plotly_dark`, completamente desconectado da estética editorial de papel do restante do site (`lgrando.com.br`).
3. **Bugs silenciosos de borda:** na Semana 53 (ainda em andamento), sem medição nova de cintura, o card zerava para `0.0 cm` e celebrava uma redução absurda de `-135.8 cm`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a1.png" alt="Tela de hibernação do Streamlit Community Cloud por inatividade" width="1436" height="832" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela de hibernação do Streamlit Community Cloud exibida após períodos de inatividade.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a2.png" alt="Dashboard antigo no Streamlit exibindo o bug da cintura zerada na Semana 53" width="1701" height="739" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Dashboard anterior no Streamlit em modo escuro, exibindo o bug da cintura zerada (<code>0.0 cm</code>) na Semana 53 parcial.</figcaption>
</figure>

A solução foi aposentar o servidor Python em tempo real e trazer o painel para dentro do próprio site estático, em [`/leo-tracker/`](/leo-tracker/). Mais do que uma migração de stack, transformei a tarefa em um experimento prático de **engenharia assistida por múltiplos agentes** dentro do Antigravity.

---

## A nova arquitetura: estática, leve e sem servidor

Dados fisiológicos e treinos de ciclismo não precisam de atualização em tempo real. Manter um servidor Python acordado 24/7 para exibir séries semanais era desperdício. A nova arquitetura empurra todo o processamento para o tempo de build:

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/flow.png" alt="Fluxograma editorial do pipeline de dados estático do Leo-Tracker (Neon + Intervals.icu para Astro via GitHub Actions)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Pipeline estático do Leo-Tracker: Neon PostgreSQL e Intervals.icu agregados via GitHub Actions em <code>src/data/leo-tracker.json</code> para o build estático do Astro.</figcaption>
</figure>

Duas escolhas enxugaram drasticamente o projeto:

- **ETL sem Pandas nem SQLAlchemy:** o script de extração e agregação usa apenas Python puro com `psycopg[binary]` e `requests`. O workflow no GitHub Actions sobe, extrai e grava o snapshot em cerca de 20 segundos.
- **Apache ECharts modular (`SVGRenderer`):** muito mais leve que o Plotly.js e com controle fino sobre a paleta editorial (`#F4EFE6`, `#23201C`, `#2B4C65`, `#9E3F24` e `IBM Plex Mono` nos eixos), sem modo escuro e sem cantos arredondados.

---

## Pré-voo: segurança e regras antes da primeira linha de código

Antes de abrir qualquer chat com agente de IA, preparei o ambiente com três travas simples:

- **Secrets isolados no GitHub:** `NEON_DATABASE_URL`, `INTERVALS_ATHLETE_ID` e `INTERVALS_API_KEY` foram cadastrados diretamente no repositório. O desenvolvimento local rodaria 100% sobre dados mockados.
- **Branch de checkpoint e pasta `tmp/` ignorada:** criei uma branch isolada (`checkpoint/antigravity-...`), adicionei `tmp/` ao `.gitignore` e copiei o script antigo (`dashboardbike.py`) para lá apenas como referência de cálculo.
- **Contrato no `AGENTS.md`:** formalizei na raiz do repositório a identidade visual do site e um fluxo sequencial de quatro papéis — o **Quarteto**.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a3.png" alt="Credenciais cadastradas em Repository Secrets no GitHub Actions" width="1191" height="303" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Credenciais do Neon e do Intervals.icu isoladas em <strong>Repository Secrets</strong> no GitHub Actions.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a7.png" alt="Definição do fluxo multiagente Quarteto no arquivo AGENTS.md" width="958" height="655" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Contrato do fluxo sequencial de quatro papéis (Ideador, Crítico, Programador e Testador) registrado no <code>AGENTS.md</code>.</figcaption>
</figure>

---

## O Quarteto em ação: quebrando o viés de contexto

Quando pedimos para um único chat de IA planejar, revisar, programar e testar, o modelo tende a passar pano para as próprias escolhas e acumula ruído no histórico. No **Quarteto**, cada papel roda como uma corrida de revezamento: os agentes passam o bastão apenas pelos arquivos Markdown salvos em `tmp/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/quarteto.png" alt="Infográfico do fluxo sequencial do Quarteto de Agentes entre AGENTS.md e MEMORY.md" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Orquestração sequencial do Quarteto de Agentes: passagem de bastão via <code>tmp/</code> sob as regras do <code>AGENTS.md</code> e consolidação no <code>MEMORY.md</code>.</figcaption>
</figure>

### 1. O Ideador (Arquitetura e Contrato)

Sem alterar nenhum arquivo de produção, o primeiro agente leu o repositório e o script antigo, gerando o plano técnico em `tmp/plano-leo-tracker.md`. Além de justificar a escolha do Apache ECharts modular (~6× menor que o Plotly), ele próprio sinalizou três pontos sensíveis para o próximo papel auditar: divergência de tema no `global.css`, decaimento de `CTL`/`ATL` em semanas sem pedal via `/wellness` e o denominador nutricional em semanas incompletas.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a9.png" alt="Entrega do Ideador justificando o Apache ECharts e listando pontos críticos para auditoria" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Plano do Ideador justificando o Apache ECharts modular e destacando os riscos de arquitetura para a revisão do Crítico.</figcaption>
</figure>

### 2. O Crítico (Auditoria em chat limpo)

Em uma conversa zerada, o Crítico leu `tmp/plano-leo-tracker.md` e levantou problemas reais que teriam ido direto para produção:

- **Incompatibilidade com `hx-boost="true"`:** o site usa HTMX para navegação interna. Um bloco `<style>` isolado dentro da página Astro seria ignorado nas transições. A correção exigida foi escopar a paleta de papel diretamente em `src/styles/global.css` via `html[data-theme]:has(#leo-tracker-app)` e controlar todo o ciclo de vida dos gráficos (`htmx:beforeSwap`, `htmx:afterSwap`, `htmx:historyRestore`) com `AbortController`.
- **Blindagem de dados e SEO:** conexão Neon estritamente `read_only`, proibição de `SELECT *` ou dados sensíveis no JSON e `noindex` automático enquanto `is_mock: true` estiver ativo.
- **Correção da cintura e histórico completo:** regra `last non-null` para o KPI de cintura e janela fixa do Intervals.icu desde `2026-05-01` (substituindo a janela móvel de 150 dias que cortava pedais antigos).

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a10.png" alt="Auditoria do Crítico apontando escopo CSS com :has(), ciclo hx-boost, privacidade e noindex" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Auditoria do Crítico em chat limpo: correções obrigatórias de CSS (<code>:has()</code>), ciclo <code>hx-boost</code>, privacidade e <code>noindex</code> em modo mock.</figcaption>
</figure>

### 3. O Programador (Implementação com Mock e trava humana)

Seguindo a especificação aprovada em `tmp/revisao-critico.md`, o Programador criou 7 arquivos (+3.537 linhas), incluindo o ETL em Python puro, o workflow do GitHub Actions, a página Astro, o módulo de gráficos e um `leo-tracker.json` mockado com casos de borda reais (semana sem sensor de cadência, semana de repouso e Semana 53 parcial sem medição de cintura).

Respeitando o `AGENTS.md`, ele parou antes de tocar no `package.json` e pediu autorização explícita para executar `npm install echarts` (instalando a versão `^6.1.0`).

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a11.png" alt="Entrega do Programador com os 7 arquivos criados e pedido de confirmação manual para instalar echarts" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Resumo da implementação do Programador (7 arquivos sobre dados mockados) e pausa solicitando autorização para <code>npm install echarts</code>.</figcaption>
</figure>

### 4. O Testador (Build, navegador real e caça a bugs visuais)

Em um novo chat limpo e com o modo de revisão manual ativado, o Testador rodou `npm run build`, validou a sintaxe de Python e YAML, auditou o repositório atrás de segredos hardcoded e acionou o subagente **QA Browser Validator** — que novamente pediu permissão explícita antes de abrir o servidor local `127.0.0.1:4321/leo-tracker/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a15.png" alt="Subagente QA Browser Validator solicitando permissão para abrir 127.0.0.1:4321/leo-tracker/" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Subagente <strong>QA Browser Validator</strong> solicitando confirmação explícita antes de inspecionar o servidor local em <code>127.0.0.1:4321/leo-tracker/</code>.</figcaption>
</figure>

Foi nessa inspeção em navegador real (desktop `1280×900` e mobile `375×812`) que o papel independente mais brilhou. O Testador encontrou dois defeitos visuais na Figura 3 (gráfico PMC) que passariam batido em testes de build:

- A série **Prontidão (TSB)** herdava o azul padrão `#5470C6` do ECharts na legenda, fugindo da paleta editorial.
- O rótulo interno `"Zona Ideal (-10 a +5)"` colidia com as barras negativas e os 7 ticks do eixo Y ficavam espremidos em telas de `375px`.

Ele propôs a correção cirúrgica em `leo-tracker-charts.js`, reconstruiu o projeto e revalidou tudo sem erros no console.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a17.png" alt="Diagnóstico do Testador sobre colisão de rótulo e ticks do eixo Y em 375px no gráfico PMC" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Diagnóstico visual do Testador no gráfico PMC: colisão do rótulo da zona ideal e acúmulo de ticks no eixo Y em largura mobile (<code>375px</code>).</figcaption>
</figure>

O resultado nos KPIs fechou o ciclo aberto na captura anterior do Streamlit: mesmo na semana parcial sem registro novo, a cintura deixou de zerar e passou a exibir o último valor válido (`114,5 cm`) com referência explícita à semana de origem (`S51`), tudo dentro da estética editorial de papel.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a18.png" alt="Validação dos 4 KPIs na estética papel com a cintura corrigida exibindo 114,5 cm (S51)" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">KPIs validados na estética editorial de papel: cintura preservando o último valor válido (<code>114,5 cm</code>, S51) mesmo com a semana atual em andamento.</figcaption>
</figure>

---

## Memória permanente (`MEMORY.md`) e o bug real no primeiro deploy

Quando uma sprint termina e apagamos a pasta `tmp/`, todo o aprendizado da auditoria e dos testes tende a evaporar. Para evitar repetir erros em sessões futuras, pedi ao próprio Testador para criar um arquivo `MEMORY.md` na raiz do repositório, ao lado do `AGENTS.md`. A divisão de papéis ficou clara:

- **`AGENTS.md`:** regras fixas e constituição do projeto.
- **`MEMORY.md`:** memória de longo prazo (decisões arquiteturais, gotchas do ECharts/HTMX e achados de QA).
- **`tmp/`:** memória de trabalho descartável da sprint.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a21.png" alt="Arquivo MEMORY.md criado na raiz do repositório ao lado do AGENTS.md" width="1906" height="702" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Arquivo <code>MEMORY.md</code> consolidado na raiz do repositório ao lado do <code>AGENTS.md</code> para registrar decisões estáveis e armadilhas de QA.</figcaption>
</figure>

Com o código aprovado, autorizei a limpeza (`__pycache__`), o stage seletivo dos 12 arquivos da entrega, o merge na `main` e o `git push` (que inclusive exigiu um `git rebase` limpo porque outro workflow automático do site — o de métricas do OpenAlex — havia acabado de fazer commit na `main`).

Na hora da verdade, ao disparar o workflow manual no GitHub Actions, veio o banho de realidade que nenhum mock prevê:

```text
[leo-tracker] ERRO: invalid connection option ""***ep-square-rice-.../neondb?sslmode"
Error: Process completed with exit code 1.
```

A falha foi puramente humana: ao copiar a string de conexão de um `.env` local para o GitHub Secrets, as aspas ao redor da URL foram junto. Sem começar estritamente com `postgresql://`, o `psycopg` tentou interpretar a string como pares chave=valor. Bastou editar o secret, remover as aspas e rodar novamente. Em 20 segundos, o workflow ficou verde, substituiu o JSON mockado pelos meus dados reais e desativou automaticamente o `noindex`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a26.png" alt="Histórico do GitHub Actions mostrando a falha inicial (#1) e a execução bem-sucedida em 20 segundos (#2)" width="1899" height="746" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Histórico do workflow no GitHub Actions: falha inicial (#1) pelas aspas no secret e execução verde em 20 segundos (#2) após a correção.</figcaption>
</figure>

---

## O que fica desta migração (e próximos passos)

O [`/leo-tracker/`](/leo-tracker/) agora carrega instantaneamente como HTML estático, sem tela de hibernação, fiel à tipografia do site e atualizado automaticamente toda manhã pelo GitHub Actions.

Do ponto de vista de processo, a maior lição foi confirmar que **separar contexto importa mais do que escrever um prompt perfeito**. O Crítico e o Testador só encontraram problemas reais (como o comportamento do `hx-boost` com `<style>` e a colisão de rótulos no mobile) porque entraram na tarefa sem o viés de quem escreveu o código.

Operar o Quarteto manualmente ainda exige disciplina para abrir chats limpos e repassar prompts. Os próximos dois passos naturais dessa jornada já estão no radar: criar uma página `/projects/` para centralizar ferramentas vivas na navegação do site e, em um post futuro, automatizar o revezamento do Quarteto via CLI — mantendo sempre uma pausa humana antes de tocar no código de produção.
