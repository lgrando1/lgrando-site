---
title: 'From Sleeping Streamlit to Static Astro: Migrating Leo-Tracker with a Four-Agent Quartet'
slug: leo-tracker-v2-en
date: '2026-12-31'
lang: en
translationKey: leo-tracker-v2
kind: technical-note
math: false
featured: false
summary: One year after the first Leo-Tracker post, I migrated my physiological and cycling dashboard (Neon + Intervals.icu) to a static GitHub Actions pipeline using multi-agent orchestration, AGENTS.md, and MEMORY.md.
tags:
- astro
- python
- github-actions
- echarts
- ai-agents
- intervals-icu
- software-engineering
---

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/tldr.png" alt="TL;DR infographic comparing the previous Streamlit setup and the new static Astro dashboard (diagram labels in Portuguese)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Visual summary (TL;DR): from a sleeping Streamlit app to a static Astro dashboard built with four agents and pure-Python ETL <em>(diagram labels in Portuguese)</em>.</figcaption>
</figure>

One year ago, I published the [first post on Leo-Tracker](/post/leotracker/) *(in Portuguese)*. That note explained how I combined nutrition and anthropometric records inside a Neon PostgreSQL database. In May 2026, I started cycling regularly and integrated telemetry from **Intervals.icu**. The platform is free and exposes training-load metrics (`CTL`, `ATL`, `TSB`, and `TSS`) through a simple REST API.

The original dashboard ran on Streamlit Community Cloud and had three practical problems:

1. The application went to sleep after idle periods. Visitors had to wait for the container to restart before seeing any chart.
2. The `plotly_dark` theme clashed with the print-inspired paper aesthetic of the rest of the site (`lgrando.com.br`).
3. During Week 53 (still in progress), a missing waist measurement made the KPI card display `0.0 cm`. That produced a false `-135.8 cm` drop.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a1.png" alt="Streamlit Community Cloud sleep screen displayed after inactivity" width="1436" height="832" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Streamlit Community Cloud hibernation screen shown after periods of inactivity.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a2.png" alt="Previous Streamlit dashboard in dark mode showing the zeroed waist bug on Week 53" width="1701" height="739" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Previous Streamlit dashboard in dark mode, showing the zeroed waist bug (<code>0.0 cm</code>) on the partial Week 53.</figcaption>
</figure>

To fix these issues, I retired the live Python server and moved the dashboard into the static site at [`/leo-tracker/`](/leo-tracker/). I also used this migration to test a multi-agent engineering workflow inside Google Antigravity.

---

## The New Architecture: Static, Lightweight, and Serverless

Physiological logs and cycling rides do not require real-time updates. Keeping a Python server running around the clock to display weekly series adds cost and latency with no practical benefit. The new architecture moves all data processing to build time:

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/flow.png" alt="Editorial flowchart of the static Leo-Tracker data pipeline from Neon and Intervals.icu to Astro via GitHub Actions (diagram labels in Portuguese)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Static Leo-Tracker pipeline: Neon PostgreSQL and Intervals.icu aggregated by GitHub Actions into <code>src/data/leo-tracker.json</code> for the static Astro build <em>(diagram labels in Portuguese)</em>.</figcaption>
</figure>

Two technical choices reduced both bundle size and execution time:

- The ETL (Extract, Transform, Load) script uses pure Python with `psycopg[binary]` and `requests`, without Pandas or SQLAlchemy. The GitHub Actions workflow fetches the data and writes the snapshot in roughly 20 seconds.
- The front end uses modular Apache ECharts (`SVGRenderer`), which is smaller than Plotly.js. ECharts supports the editorial palette (`#F4EFE6`, `#23201C`, `#2B4C65`, `#9E3F24`) and `IBM Plex Mono` axis labels without dark mode or rounded cards.

---

## Preflight: Security and Rules Before the First Line of Code

Before opening any chat with an AI agent, I set up three guardrails in the repository:

- I stored `NEON_DATABASE_URL`, `INTERVALS_ATHLETE_ID`, and `INTERVALS_API_KEY` in GitHub Repository Secrets. Local development ran strictly against mocked data.
- I created a checkpoint branch (`checkpoint/antigravity-...`) and added `tmp/` to `.gitignore`. I copied the old script (`dashboardbike.py`) into `tmp/` as a calculation reference only.
- I documented the site's visual rules and a four-role sequential workflow, called the **Quartet** (*Quarteto*), in `AGENTS.md`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a3.png" alt="Credentials stored as Repository Secrets in GitHub Actions" width="1191" height="303" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Neon and Intervals.icu credentials isolated in <strong>Repository Secrets</strong> inside GitHub Actions.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a7.png" alt="Definition of the four-role Quartet multi-agent workflow in AGENTS.md" width="958" height="655" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Sequential four-role workflow contract (Ideator, Critic, Programmer, and Tester) recorded in <code>AGENTS.md</code>.</figcaption>
</figure>

---

## The Quartet in Action: Breaking Context Bias

When a single AI chat plans, reviews, writes code, and tests, the model tends to defend its own choices and accumulates noise. In the **Quartet**, each role runs in a clean chat session. Agents pass context exclusively through Markdown files saved in `tmp/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/quarteto.png" alt="Infographic of the sequential Agent Quartet workflow between AGENTS.md and MEMORY.md (diagram labels in Portuguese)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Sequential orchestration of the Agent Quartet: handoffs through <code>tmp/</code> under <code>AGENTS.md</code> rules and consolidation in <code>MEMORY.md</code> <em>(diagram labels in Portuguese)</em>.</figcaption>
</figure>

### 1. The Ideator (Architecture and Contract)

The first agent inspected the repository and the old script without modifying production files. It wrote the technical plan in `tmp/plano-leo-tracker.md` and justified modular Apache ECharts (roughly 6× smaller than Plotly). The Ideator also flagged three risks for the next role: theme divergence in `global.css`, `CTL`/`ATL` decay during rest weeks via `/wellness`, and the nutrition denominator during incomplete weeks.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a9.png" alt="Ideator deliverable justifying Apache ECharts and listing critical points for audit" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Ideator plan justifying modular Apache ECharts and highlighting architecture risks for the Critic review.</figcaption>
</figure>

### 2. The Critic (Audit in a Clean Chat)

In a fresh chat, the Critic audited `tmp/plano-leo-tracker.md` and caught bugs that would have reached production:

- The site uses HTMX with `hx-boost="true"` for internal navigation, so a page-scoped `<style>` block would not apply during transitions. The Critic required scoping the paper palette in `src/styles/global.css` via `html[data-theme]:has(#leo-tracker-app)` and managing chart lifecycle hooks (`htmx:beforeSwap`, `htmx:afterSwap`, `htmx:historyRestore`) with `AbortController`.
- To protect personal data and avoid indexing mock numbers, the Critic required a `read_only` Neon connection, banned `SELECT *` and sensitive fields from the JSON output, and mandated automatic `noindex` while `is_mock: true` is active.
- The Critic established the `last non-null` rule for the waist KPI and fixed the Intervals.icu start date at `2026-05-01`, replacing the 150-day rolling window that truncated older rides.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a10.png" alt="Critic audit flagging CSS scoping with :has(), hx-boost lifecycle, privacy, and noindex" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Critic audit in a clean chat: mandatory fixes for CSS (<code>:has()</code>), <code>hx-boost</code> lifecycle, privacy, and <code>noindex</code> in mock mode.</figcaption>
</figure>

### 3. The Programmer (Mock Implementation and Human Gate)

The Programmer implemented the specification approved in `tmp/revisao-critico.md` and created 7 files (+3,537 lines). The delivery included the pure-Python ETL, the GitHub Actions workflow, the Astro page, the chart module, and a mocked `leo-tracker.json`. That mock simulated real edge cases: a week without a cadence sensor, a rest week, and a partial Week 53 without a waist measurement.

Following `AGENTS.md`, the agent stopped before editing `package.json` and asked for explicit approval to run `npm install echarts`, which installed version `^6.1.0`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a11.png" alt="Programmer deliverable listing 7 created files and asking manual approval to install echarts" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Programmer implementation summary (7 files built on mocked data) pausing to request permission for <code>npm install echarts</code>.</figcaption>
</figure>

### 4. The Tester (Build, Real Browser, and Visual Bug Hunt)

In another clean chat with manual review enabled, the Tester ran `npm run build`, checked Python and YAML syntax, and scanned for hardcoded secrets. It then launched the **QA Browser Validator** subagent, which asked for explicit permission before opening `127.0.0.1:4321/leo-tracker/`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a15.png" alt="QA Browser Validator subagent requesting permission to open 127.0.0.1:4321/leo-tracker/" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>QA Browser Validator</strong> subagent requesting explicit confirmation before inspecting the local server at <code>127.0.0.1:4321/leo-tracker/</code>.</figcaption>
</figure>

During real-browser inspection (desktop `1280×900` and mobile `375×812`), the Tester found two visual defects in Figure 3 (the Performance Management Chart, or PMC) that a standard build cannot catch:

- The **Readiness (TSB)** series inherited the default ECharts blue (`#5470C6`) in the legend, outside the editorial palette.
- The internal label `"Zona Ideal (-10 a +5)"` collided with negative bars, and 7 Y-axis ticks crowded the `375px` viewport.

The Tester proposed a fix in `leo-tracker-charts.js`, rebuilt the site, and confirmed zero console errors.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a17.png" alt="Tester diagnosis of label collision and Y-axis ticks at 375px in the PMC chart" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Visual QA diagnosis on the PMC chart: ideal-zone label collision and crowded Y-axis ticks at mobile width (<code>375px</code>).</figcaption>
</figure>

The KPI cards confirmed that the Streamlit bug was fixed. Even during a partial week with no new measurement, the waist metric stopped resetting to zero. The card now displays the last valid reading (`114.5 cm`) with an explicit reference to its source week (`S51`) in the paper editorial layout.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a18.png" alt="Validation of the 4 KPI cards in paper aesthetic with waist corrected to 114.5 cm (S51)" width="1284" height="693" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Validated KPI cards in the paper editorial layout: waist preserves the last valid reading (<code>114.5 cm</code>, S51) while the current week is still in progress.</figcaption>
</figure>

---

## Permanent Memory (`MEMORY.md`) and a Real Bug on the First Deploy

When a sprint ends and we delete `tmp/`, audit lessons and QA discoveries disappear with it. To avoid repeating the same mistakes in future sessions, I asked the Tester to create `MEMORY.md` at the repository root alongside `AGENTS.md`. Each file owns a distinct role:

- `AGENTS.md` stores the permanent project rules.
- `MEMORY.md` records architectural decisions, ECharts and HTMX gotchas, and QA findings.
- `tmp/` acts as a disposable scratchpad during a sprint.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a21.png" alt="MEMORY.md created at the repository root next to AGENTS.md" width="1906" height="702" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <code>MEMORY.md</code> file consolidated at the repository root beside <code>AGENTS.md</code> to keep stable decisions and QA gotchas.</figcaption>
</figure>

Once the code passed review, I approved deleting `__pycache__`, selectively staging the 12 deliverable files, merging into `main`, and running `git push`. Before pushing, I ran `git rebase` because the automated OpenAlex metrics workflow had just pushed a commit to `main`.

Triggering the manual workflow in GitHub Actions exposed a failure that mock tests cannot detect:

```text
[leo-tracker] ERRO: invalid connection option ""***ep-square-rice-.../neondb?sslmode"
Error: Process completed with exit code 1.
```

The root cause was manual copy-paste. When copying the connection string from a local `.env` file into GitHub Secrets, I included the surrounding quotation marks. Because the string no longer started with `postgresql://`, `psycopg` tried to parse it as key-value options. I removed the quotes in the secret and re-ran the workflow. In 20 seconds, the job succeeded, replaced the mocked JSON with real data, and automatically cleared `noindex`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/leo-tracker-v2/a26.png" alt="GitHub Actions history showing the initial failure (#1) and successful 20-second run (#2)" width="1899" height="746" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">GitHub Actions workflow history: initial failure (#1) from quotes in the secret and green 20-second run (#2) after fixing it.</figcaption>
</figure>

---

## Takeaways and Next Steps

[`/leo-tracker/`](/leo-tracker/) now loads as static HTML with no hibernation screen and matches the site's typography. GitHub Actions updates the snapshot automatically every morning.

The workflow confirmed one practical rule: **separating context matters more than tuning a single prompt**. The Critic and the Tester caught real bugs (`hx-boost` behavior with `<style>` tags and mobile label collisions) because they entered the review without the author's confirmation bias.

The dashboard is listed alongside other active tools on the new [`/projects/`](/projects/) page in the main navigation. Running the Quartet manually still requires discipline to open clean chats and pass files between stages. In a future post, I plan to automate that handoff via CLI while keeping a human gate before production edits.

---

> **Transparency note:** I used AI tools for code orchestration, the three editorial infographics, editorial review, and English translation of this post. I defined the architecture, validated the real data, and reviewed all published content.
