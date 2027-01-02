---
title: 'Do Streamlit adormecido ao Astro estático: migrando o Leo-Tracker com um quarteto de agentes'
slug: leo-tracker-v2
date: '2026-12-31'
lang: pt-BR
translationKey: leo-tracker-v2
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

Há um ano, publiquei o [primeiro post sobre o Leo-Tracker](/post/leotracker/). Nele, mostrei como eu cruzava dados nutricionais e antropométricos em um banco PostgreSQL no Neon. Em maio de 2026, passei a pedalar com frequência e integrei a telemetria do **Intervals.icu**. A plataforma é gratuita e fornece métricas de carga de treino (`CTL`, `ATL`, `TSB` e `TSS`) por uma API REST simples.

O painel rodava no Streamlit Community Cloud e apresentava três problemas práticos:

1. O aplicativo hibernava por inatividade. Quem abria o link precisava esperar o container reiniciar.
2. O tema `plotly_dark` destoava da estética editorial de papel do restante do site (`lgrando.com.br`).
3. Na Semana 53 (ainda em andamento), a falta de uma nova medição de cintura fazia o card exibir `0.0 cm`, gerando uma redução falsa de `-135.8 cm`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a1.png" alt="Tela de hibernação do Streamlit Community Cloud por inatividade" width="1436" height="832" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela de hibernação do Streamlit Community Cloud exibida após períodos de inatividade.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a2.png" alt="Dashboard antigo no Streamlit exibindo o bug da cintura zerada na Semana 53" width="1701" height="739" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Dashboard anterior no Streamlit em modo escuro, exibindo o bug da cintura zerada (<code>0.0 cm</code>) na Semana 53 parcial.</figcaption>
</figure>

Para resolver esses problemas, desliguei o servidor Python em tempo real e levei o painel para o site estático, em [`/leo-tracker/`](/leo-tracker/). Aproveitei a migração para testar um fluxo de engenharia assistida por múltiplos agentes no Antigravity.

---

## A nova arquitetura: estática, leve e sem servidor

Dados fisiológicos e treinos de ciclismo não exigem atualização em tempo real. Manter um servidor Python ativo 24 horas por dia para exibir séries semanais gera custo e latência sem ganho prático. A nova arquitetura move todo o processamento para o momento do build:

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/flow.png" alt="Fluxograma editorial do pipeline de dados estático do Leo-Tracker (Neon + Intervals.icu para Astro via GitHub Actions)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Pipeline estático do Leo-Tracker: Neon PostgreSQL e Intervals.icu agregados via GitHub Actions em <code>src/data/leo-tracker.json</code> para o build estático do Astro.</figcaption>
</figure>

Duas decisões técnicas reduziram o tamanho e o tempo de execução do projeto:

- O script de extração e agregação usa apenas Python puro com `psycopg[binary]` e `requests`, sem Pandas nem SQLAlchemy. O workflow no GitHub Actions extrai os dados e grava o snapshot em cerca de 20 segundos.
- O front-end usa Apache ECharts modular (`SVGRenderer`), que é mais leve que o Plotly.js. Ele permite aplicar a paleta editorial (`#F4EFE6`, `#23201C`, `#2B4C65`, `#9E3F24`) e a fonte `IBM Plex Mono` nos eixos, sem modo escuro nem cantos arredondados.

---

## Pré-voo: segurança e regras antes da primeira linha de código

Antes de abrir qualquer chat com um agente de IA, preparei três travas no repositório:

- Cadastrei `NEON_DATABASE_URL`, `INTERVALS_ATHLETE_ID` e `INTERVALS_API_KEY` nos Repository Secrets do GitHub. Assim, todo o desenvolvimento local rodou sobre dados mockados.
- Criei uma branch de checkpoint (`checkpoint/antigravity-...`) e adicionei `tmp/` ao `.gitignore`. Copiei o script antigo (`dashboardbike.py`) para `tmp/` apenas como referência de cálculo.
- Registrei no `AGENTS.md` a identidade visual do site e o fluxo sequencial de quatro papéis, que chamei de **Quarteto**.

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

Quando um único chat de IA planeja, revisa, programa e testa, o modelo tende a defender as próprias escolhas e acumula ruído no histórico. No **Quarteto**, cada papel roda em um chat limpo. Os agentes trocam informações apenas pelos arquivos Markdown salvos em `tmp/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/quarteto.png" alt="Infográfico do fluxo sequencial do Quarteto de Agentes entre AGENTS.md e MEMORY.md" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Orquestração sequencial do Quarteto de Agentes: passagem de bastão via <code>tmp/</code> sob as regras do <code>AGENTS.md</code> e consolidação no <code>MEMORY.md</code>.</figcaption>
</figure>

### 1. O Ideador (Arquitetura e Contrato)

O primeiro agente leu o repositório e o script antigo sem alterar arquivos de produção. Ele escreveu o plano técnico em `tmp/plano-leo-tracker.md` e justificou a escolha do Apache ECharts modular (~6× menor que o Plotly). O próprio Ideador também apontou três riscos para o próximo agente revisar: a divergência de tema no `global.css`, o decaimento de `CTL`/`ATL` em semanas sem pedal via `/wellness` e o denominador nutricional em semanas incompletas.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a9.png" alt="Entrega do Ideador justificando o Apache ECharts e listando pontos críticos para auditoria" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Plano do Ideador justificando o Apache ECharts modular e destacando os riscos de arquitetura para a revisão do Crítico.</figcaption>
</figure>

### 2. O Crítico (Auditoria em chat limpo)

Em um chat novo, o Crítico leu `tmp/plano-leo-tracker.md` e encontrou falhas que teriam chegado à produção:

- O site usa HTMX com `hx-boost="true"` na navegação interna, e um bloco `<style>` isolado na página Astro não seria aplicado nas transições. O Crítico exigiu escopar a paleta de papel em `src/styles/global.css` via `html[data-theme]:has(#leo-tracker-app)` e gerenciar o ciclo de vida dos gráficos (`htmx:beforeSwap`, `htmx:afterSwap`, `htmx:historyRestore`) com `AbortController`.
- Para proteger os dados e evitar indexação indevida, ele exigiu conexão `read_only` no Neon, vetou `SELECT *` e campos sensíveis no JSON e determinou `noindex` automático enquanto `is_mock: true` estiver ativo.
- Ele definiu a regra `last non-null` para o KPI de cintura e fixou a janela do Intervals.icu a partir de `2026-05-01`, no lugar da janela móvel de 150 dias que cortava pedais antigos.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a10.png" alt="Auditoria do Crítico apontando escopo CSS com :has(), ciclo hx-boost, privacidade e noindex" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Auditoria do Crítico em chat limpo: correções obrigatórias de CSS (<code>:has()</code>), ciclo <code>hx-boost</code>, privacidade e <code>noindex</code> em modo mock.</figcaption>
</figure>

### 3. O Programador (Implementação com Mock e trava humana)

O Programador implementou a especificação aprovada em `tmp/revisao-critico.md` e criou 7 arquivos (+3.537 linhas). A entrega reuniu o ETL em Python puro, o workflow do GitHub Actions, a página Astro, o módulo de gráficos e um `leo-tracker.json` mockado. Esse mock já simulava casos de borda reais: semana sem sensor de cadência, semana de repouso e Semana 53 parcial sem medição de cintura.

Conforme o `AGENTS.md`, o agente parou antes de editar o `package.json` e pediu autorização explícita para rodar `npm install echarts`, que instalou a versão `^6.1.0`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a11.png" alt="Entrega do Programador com os 7 arquivos criados e pedido de confirmação manual para instalar echarts" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Resumo da implementação do Programador (7 arquivos sobre dados mockados) e pausa solicitando autorização para <code>npm install echarts</code>.</figcaption>
</figure>

### 4. O Testador (Build, navegador real e caça a bugs visuais)

Em um novo chat limpo, com revisão manual ativada, o Testador rodou `npm run build`, validou a sintaxe de Python e YAML e procurou segredos hardcoded no repositório. Depois, acionou o subagente **QA Browser Validator**, que pediu permissão explícita antes de abrir o servidor local `127.0.0.1:4321/leo-tracker/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a15.png" alt="Subagente QA Browser Validator solicitando permissão para abrir 127.0.0.1:4321/leo-tracker/" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Subagente <strong>QA Browser Validator</strong> solicitando confirmação explícita antes de inspecionar o servidor local em <code>127.0.0.1:4321/leo-tracker/</code>.</figcaption>
</figure>

Na inspeção em navegador real (desktop `1280×900` e mobile `375×812`), o Testador encontrou dois defeitos visuais na Figura 3 (gráfico PMC) que um build comum não detecta:

- A série **Prontidão (TSB)** herdou o azul padrão `#5470C6` do ECharts na legenda, fora da paleta editorial.
- O rótulo interno `"Zona Ideal (-10 a +5)"` colidiu com as barras negativas, e os 7 ticks do eixo Y ficaram espremidos na largura de `375px`.

O Testador propôs o ajuste em `leo-tracker-charts.js`, rodou o build de novo e confirmou que não havia erros no console.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a17.png" alt="Diagnóstico do Testador sobre colisão de rótulo e ticks do eixo Y em 375px no gráfico PMC" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Diagnóstico visual do Testador no gráfico PMC: colisão do rótulo da zona ideal e acúmulo de ticks no eixo Y em largura mobile (<code>375px</code>).</figcaption>
</figure>

Os KPIs confirmaram a correção do erro visto antes no Streamlit. Mesmo na semana parcial sem nova medição, a cintura deixou de zerar. O bloco passou a mostrar o último valor válido (`114,5 cm`) com referência explícita à semana de origem (`S51`), seguindo a estética editorial de papel.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a18.png" alt="Validação dos 4 KPIs na estética papel com a cintura corrigida exibindo 114,5 cm (S51)" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">KPIs validados na estética editorial de papel: cintura preservando o último valor válido (<code>114,5 cm</code>, S51) mesmo com a semana atual em andamento.</figcaption>
</figure>

---

## Memória permanente (`MEMORY.md`) e o bug real no primeiro deploy

Quando uma sprint termina e apagamos a pasta `tmp/`, o aprendizado da auditoria e dos testes se perde. Para evitar repetir os mesmos erros em sessões futuras, pedi ao Testador que criasse o arquivo `MEMORY.md` na raiz do repositório, ao lado do `AGENTS.md`. Cada arquivo ficou com uma função específica:

- `AGENTS.md` guarda as regras fixas do projeto.
- `MEMORY.md` registra decisões arquiteturais, armadilhas do ECharts e do HTMX e achados de QA.
- `tmp/` serve como rascunho descartável durante a sprint.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a21.png" alt="Arquivo MEMORY.md criado na raiz do repositório ao lado do AGENTS.md" width="1906" height="702" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Arquivo <code>MEMORY.md</code> consolidado na raiz do repositório ao lado do <code>AGENTS.md</code> para registrar decisões estáveis e armadilhas de QA.</figcaption>
</figure>

Com o código aprovado, autorizei a remoção de `__pycache__`, o stage seletivo dos 12 arquivos da entrega, o merge na `main` e o `git push`. Antes do push, fiz um `git rebase` porque o workflow automático de métricas do OpenAlex havia acabado de enviar um commit para a `main`.

Ao disparar o workflow manual no GitHub Actions, apareceu uma falha que os testes com mock não pegam:

```text
[leo-tracker] ERRO: invalid connection option ""***ep-square-rice-.../neondb?sslmode"
Error: Process completed with exit code 1.
```

O erro foi de configuração manual. Ao copiar a string de conexão de um `.env` local para o GitHub Secrets, copiei junto as aspas ao redor da URL. Como o valor não começava com `postgresql://`, o `psycopg` tentou ler a string como pares chave=valor. Editei o secret para remover as aspas e rodei o workflow de novo. Em 20 segundos, a execução terminou sem erros, trocou o JSON mockado pelos meus dados reais e desativou o `noindex` automaticamente.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a26.png" alt="Histórico do GitHub Actions mostrando a falha inicial (#1) e a execução bem-sucedida em 20 segundos (#2)" width="1899" height="746" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Histórico do workflow no GitHub Actions: falha inicial (#1) pelas aspas no secret e execução verde em 20 segundos (#2) após a correção.</figcaption>
</figure>

---

## O que fica desta migração (e próximos passos)

O [`/leo-tracker/`](/leo-tracker/) agora carrega como HTML estático, sem tela de hibernação e com a mesma tipografia do site. O GitHub Actions atualiza os dados automaticamente toda manhã.

No processo de trabalho, o resultado confirmou uma regra simples: **separar o contexto importa mais do que ajustar um único prompt**. O Crítico e o Testador encontraram falhas reais (o comportamento do `hx-boost` com `<style>` e a colisão de rótulos no mobile) porque entraram na revisão sem o viés de quem escreveu o código.

O dashboard já está listado junto às outras ferramentas ativas na nova página [`/projects/`](/projects/), publicada na navegação principal do site. Operar o Quarteto manualmente ainda exige disciplina para abrir chats limpos e repassar arquivos entre etapas. Como próximo passo para um post futuro, pretendo automatizar esse revezamento via CLI, mantendo sempre uma pausa humana antes de alterar o código de produção.

---

> **Nota de transparência:** Usei ferramentas de IA na orquestração do código, na geração dos três infográficos editoriais e na revisão de texto deste post. Eu defini a arquitetura, validei os dados reais e revisei todo o conteúdo publicado.
