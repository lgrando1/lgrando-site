# Memória de Longo Prazo — lgrando.com.br

Registro conciso de decisões arquiteturais estáveis, armadilhas recorrentes e aprendizados permanentes do projeto. Não usar como log de sprint.

---

## 1. Decisões Arquiteturais (ADR Curto)

- **Pipeline 100% estático no `/leo-tracker/`:** Astro mantido em `output: "static"` (sem SSR e sem `@astrojs/cloudflare`), com fluxo `Neon PostgreSQL + Intervals.icu → scripts/update_leo_tracker.py → GitHub Actions → src/data/leo-tracker.json → src/pages/leo-tracker.astro`. Nenhuma credencial ou chamada de API chega ao cliente.
- **ETL em Python puro (`psycopg[binary]` + `requests`):** lógica de agregação semanal isolada em função pura (`build_snapshot`), testável offline sem I/O. Conexão ao Neon em modo `default_transaction_read_only=on` e `sslmode=require`, retries com backoff exponencial, escrita atômica (`os.replace`) idempotente ignorando `generated_at`, serialização estrita (`allow_nan=False`) e falha explícita (*fail-closed*) sem sobrescrever o snapshot em caso de erro. O campo `note` é estritamente estático/público (nunca populado com texto privado do banco ou da API).
- **Apache ECharts modular (`SVGRenderer`) na paleta editorial:** importação explícita via `echarts/core` apenas dos gráficos/componentes usados, renderizados em SVG sobre fundo transparente na paleta do `AGENTS.md` (`#F4EFE6`, `#EAE2D3`, `#23201C`, `#5C544B`, `#CFC5B4`, `#2B4C65`, `#9E3F24`), tipografia `IBM Plex Mono`, cantos retos (`borderRadius: 0`) e `dataZoom` tipo `slider` com `inside` bloqueado para scroll do mouse (evitando *scroll hijacking*).
- **Proteção de indexação em modo simulado:** `src/pages/leo-tracker.astro` repassa `noindex={Boolean(snapshot.is_mock)}` para `BaseLayout.astro`, impedindo indexação enquanto o JSON estiver mockado (`is_mock: true`). O ETL real omite `is_mock`.

---

## 2. Armadilhas e Soluções Permanentes (Gotchas)

- **Ciclo de vida de gráficos com `hx-boost="true"`:** o módulo ES de página no `<body>` não re-executa em visitas subsequentes nem ao usar Voltar/Avançar do navegador. Em `src/scripts/leo-tracker-charts.js`, registrar os 4 hooks uma única vez (`window.__leoTrackerHtmxBound`): `htmx:beforeHistorySave` e `htmx:beforeSwap` chamam `destroyLeoTracker()` (desconectando `ResizeObserver`, abortando listeners via `AbortController` e executando `chart.dispose()` antes do snapshot de histórico); `htmx:afterSwap` e `htmx:historyRestore` chamam `initLeoTracker()`, limpando `el.innerHTML = ''` antes de `echarts.init(...)` para eliminar SVGs órfãos ou duplicados.
- **Blindagem de tema no CSS global (`:has(#leo-tracker-app)`):** o HTMX `hx-boost` não injeta novos `<link rel="stylesheet">` do `<head>` durante transições; declarar `<style>` exclusivo na página quebraria o visual ao navegar a partir de outra rota. Toda a paleta marfim (`#F4EFE6`), o granulado de papel (`body:has(#leo-tracker-app)::before` com `feTurbulence`) e a ocultação do botão de modo escuro ficam escopados ao final de `src/styles/global.css` via `:has(#leo-tracker-app)`, aplicando e revertendo o tema sem vazar para outras páginas nem alterar `localStorage`.
- **Regra `last non-null` na cintura:** o KPI `kpis.waist` lê diretamente da série diária deduplicada de `body_measurements` (`waist_cm IS NOT NULL AND waist_cm > 0`), impedindo zeramento quando a semana em andamento ainda não tem medição e preservando deltas positivos sem mascará-los como `0 cm`. Na série semanal, a interpolação é estritamente interna entre medições reais; semanas após a última medição permanecem `null`.
- **Janela fixa do Intervals.icu (`2026-05-01`) e integridade temporal:**
  - Nunca usar janela móvel relativa (cortaria o início do ciclismo em maio/2026).
  - Ordenar `/activities` explicitamente em ordem cronológica ascendente antes de agregar.
  - Ativar `cycling.active` por início da semana do primeiro pedal (`week_start >= week_start_of(first_ride_date)`), evitando descartar a primeira semana quando o pedal inicial não cai no domingo.
  - Construir `weeks[]` em grade calendário contínua (7 em 7 dias) para nunca perder pedais em semanas sem pesagem; usar `/wellness` (com fallback exponencial 42d/7d) para decaimento real de `CTL`/`ATL` em semanas de descanso; dividir médias nutricionais por `days_logged` (evita distorção do cron às 03:00 BRT).
- **Automação resiliente no GitHub Actions (`.github/workflows/update-leo-tracker.yml`):** manter `workflow_dispatch`, `concurrency` (`cancel-in-progress: false`), `timeout-minutes: 10`, `actions/checkout@v4` com `fetch-depth: 0` e `git pull --rebase origin main` antes do `git push`, lendo credenciais exclusivamente de `${{ secrets.* }}` via `os.environ`.

---

## 3. Achados do Testador

- **ECharts — cor padrão na legenda em séries coloridas por ponto:** quando `itemStyle.color` é definido apenas nos objetos individuais de `data` (ex.: barras positivas/negativas do `TSB`), o ECharts usa o azul padrão (`#5470C6`) no ícone da legenda, violando a paleta editorial. Sempre definir também `itemStyle: { color: ... }` no nível da série.
- **ECharts — rótulos de `markArea` e ticks em subpainéis baixos (desktop e mobile):** rótulos posicionados dentro da área (`position: 'insideTopLeft'`) colidem com barras no início da série, e eixos Y com altura reduzida (~70 px) acumulam ticks em telas de `375px`. Mover a descrição da banda para o título superior do eixo (`nameLocation: 'end'`, ex.: `TSB · Zona ideal (−10 a +5)`) com `markArea.label.show: false` e `minInterval: 10` / `splitNumber: 3` garante legibilidade sem colisões em qualquer largura.
- **Telemetria do Astro CLI em ambientes restritos:** `astro build` e `astro preview` tentam criar `~/.config/astro`, podendo falhar com `ENOENT` em sandboxes ou runners sem escrita em `$HOME`. Usar `ASTRO_TELEMETRY_DISABLED=1` torna a execução determinística.
- **Artefatos de checagem Python:** `python3 -m py_compile` cria `scripts/__pycache__/` na árvore de trabalho; em validações locais, preferir `PYTHONDONTWRITEBYTECODE=1` (ou checar que `__pycache__/` esteja ignorado) para evitar arquivos não rastreados no `git status`.
