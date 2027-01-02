---
title: 'How to Turn Your Lattes CV into a Free Portfolio with Google Antigravity and Vercel'
slug: lattes-antigravity-vercel-en
date: '2026-12-30'
lang: en
translationKey: lattes-antigravity-vercel
kind: technical-note
math: false
featured: false
summary: A step-by-step guide to converting a Lattes CV XML export (or a PDF/DOCX resume) into a responsive academic site using plain HTML, Git, Google Antigravity, and free Vercel hosting.
tags:
- lattes
- portfolio
- antigravity
- ai
- git
- vercel
- github
---

Brazil's Lattes CV platform is standard in academic life, but it works poorly as a public-facing presentation outside universities. Many professors, researchers, and students postpone building a personal website because they associate the task with complex frameworks, Node.js, or paid hosting.

In this tutorial, I build an academic portfolio from scratch with zero hosting cost. The workflow uses only the `curriculo.xml` file exported from Lattes (or a resume in PDF/DOCX), **Google Antigravity**, and **Vercel**. The final result is a responsive site with light/dark mode written in **plain HTML5, CSS3, and JavaScript**.

You can inspect the live output at [portfolio-demo-pi-steel.vercel.app](https://portfolio-demo-pi-steel.vercel.app/) and browse the source code at [github.com/phdgrando/portfolio-demo](https://github.com/phdgrando/portfolio-demo).

---

## Visual Workflow Summary (TL;DR)

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/fluxograma.png" alt="Complete 8-step flowchart from Lattes CV to a free portfolio deployed on Vercel or GitHub Pages (diagram labels in Portuguese)" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Overview of the 8-step workflow: environment setup, privacy guardrails, Antigravity generation, and free deployment <em>(diagram labels in Portuguese)</em>.</figcaption>
</figure>

---

## What You Will Need

- A free **GitHub** account;
- A **Google** account compatible with the free Antigravity tier;
- A free **Vercel** account (optional if you prefer GitHub Pages);
- Your **Lattes CV** exported as XML, or a professional resume in **PDF** or **DOCX**;
- A computer running Linux, Windows, or macOS.

> **Operating system note:** I ran this tutorial on **Linux** (Debian; commands are identical on Ubuntu and Pop!_OS). On **Windows** or **macOS**, installation commands differ (`.exe` installers or `winget` instead of `apt`) and terminal syntax may vary (PowerShell or Git Bash). The step order and final output stay identical.

---

## Step 1: Install and Configure Git and the GitHub CLI

Install `git` and `gh` (the GitHub command-line interface) so you can version your site without typing passwords or manual tokens. On Linux (Debian, Ubuntu, or Pop!_OS):

```bash
sudo apt update && sudo apt install -y git gh
git --version
```

*(On Windows, install [Git for Windows](https://git-scm.com/) and [GitHub CLI](https://cli.github.com/), or run `winget install Git.Git GitHub.cli` in PowerShell.)*

Next, configure your name, email address, and default branch name:

```bash
git config --global user.name "Your Name"
git config --global user.email "your-email@example.com"
git config --global init.defaultBranch main
```

Now authenticate your terminal with GitHub:

```bash
gh auth login
```

Select the sequence: **GitHub.com → HTTPS → Yes (Authenticate Git) → Login with a web browser**. The terminal prints a one-time code to paste into your browser.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/001.png" alt="Terminal showing GitHub CLI installed and authenticated" width="823" height="575" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">GitHub CLI (<code>gh</code>) installation and browser-based authentication completed in the terminal.</figcaption>
</figure>

---

## Step 2: Install Google Antigravity

Download the official **Google Antigravity** installer for your operating system. On Debian or Ubuntu derivatives (such as Pop!_OS), use the official APT repository from the download page or the `.deb`/`.AppImage` package. On Windows, run the standard installer.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/002.png" alt="Google Antigravity welcome screen showing the Continue with Google option" width="1917" height="989" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Google Antigravity welcome screen after installation, ready for Google sign-in.</figcaption>
</figure>

On first launch:

1. Click **Continue with Google** and sign in with your account.
2. If the application asks to verify your account (**Verify**), finish authentication in the browser and click **Try again**.
3. On the **Select plan** screen, click **Next**.

> **Free plan note:** the screenshot below displays *Google AI Pro* because the test account has an active subscription. On a **free Google account**, the screen displays the free personal plan. The workflow and final output remain the same, and the free quota covers generating a plain HTML/CSS/JS portfolio.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/003.png" alt="Google Antigravity Select plan screen" width="1390" height="886" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Select plan</strong> screen displayed on first access to Google Antigravity.</figcaption>
</figure>

---

## Step 3: Create the Repository, `.gitignore`, and `AGENTS.md`

With `gh` authenticated, create the public GitHub repository and clone it locally in one command block:

```bash
cd ~
gh repo create portfolio-demo --public --add-readme --clone
cd portfolio-demo
```

Before placing your CV in the folder or invoking an artificial intelligence (AI) agent, create a **safety checkpoint branch** and two plain-text files at the root of `portfolio-demo`:

- `.gitignore` lists files that Git must ignore. It stops `curriculo.xml`, `cv.pdf`, or `cv.docx` from leaking private data to GitHub.
- `AGENTS.md` stores permanent project rules in Markdown. Instead of repeating constraints in every chat message, you write them once and instruct Antigravity to obey them.

### Best Practices for `AGENTS.md`

A focused `AGENTS.md` prevents AI agents from adding unnecessary dependencies or crossing privacy boundaries. Five practices improve results:

- Keep the file short and direct. Long texts consume context and cause agents to miss rules midway through a task.
- State explicitly what the agent must *not* do, such as avoiding frameworks, preserving `.gitignore`, or skipping `git push`.
- Put only durable project rules (stack, language, and privacy) in `AGENTS.md`, and send one-off requests in chat.
- Include simple verification, build, or check commands that the agent should run before finishing.
- When adapting the file for another project, describe the goal to an AI assistant (such as Gemini) and ask for a tailored draft.

See the open specification and real-world examples at **[agents.md](https://agents.md/)**.

### How to Create Both Files

You can create `.gitignore` and `AGENTS.md` in two ways:

**Option A: manual creation (simplest on Windows or without a terminal)**

1. Open the `portfolio-demo` folder in your file manager.

2. Create a plain-text file named **`.gitignore`** (using Notepad, Mousepad, VS Code, or any simple editor) and paste:

   ```text
   curriculo.xml
   cv.pdf
   cv.docx
   curriculo.txt
   ```

3. Create a second plain-text file in the same folder named **`AGENTS.md`** (mind the uppercase letters and `.md` extension) and paste:

   ```markdown
   # Regras do Projeto
   - Stack: apenas HTML5, CSS3 e JavaScript puro (sem frameworks, sem Astro, sem Node/npm, sem build).
   - Hospedagem: estática na raiz `/`.
   - Idioma: Português do Brasil (`pt-BR`).
   - Privacidade: nunca incluir CPF, RG, telefone pessoal ou endereço residencial presentes no currículo.
   - Arquivos finais: `index.html`, `style.css` e `script.js`.
   ```

**Option B: terminal creation (Linux, macOS, or Git Bash)**

To create the checkpoint branch and both files in a single step:

```bash
git checkout -b "checkpoint/antigravity-$(date +%Y%m%d-%H%M)"

cat << 'EOF' > .gitignore
curriculo.xml
cv.pdf
cv.docx
curriculo.txt
EOF

cat << 'EOF' > AGENTS.md
# Regras do Projeto
- Stack: apenas HTML5, CSS3 e JavaScript puro (sem frameworks, sem Astro, sem Node/npm, sem build).
- Hospedagem: estática na raiz `/`.
- Idioma: Português do Brasil (`pt-BR`).
- Privacidade: nunca incluir CPF, RG, telefone pessoal ou endereço residencial presentes no currículo.
- Arquivos finais: `index.html`, `style.css` e `script.js`.
EOF
```

### Save the Checkpoint

If you created the files manually, first run `git checkout -b "checkpoint/antigravity"`. Then commit this clean baseline:

```bash
git add .gitignore AGENTS.md
git commit -m "checkpoint: pre-antigravity"
```

This checkpoint prevents two common mistakes: publishing sensitive data to a public repository and losing track of what the agent edited.

---

## Step 4: Prepare Your CV (Lattes XML, PDF, or DOCX)

This tutorial uses the **Lattes XML export**, but you can also start from a **PDF** (`cv.pdf`) or **Word** (`cv.docx`) resume. That option works well outside academia or for professionals using a standard resume. Save the file inside `portfolio-demo`, confirm the filename appears in `.gitignore`, and reference `@cv.pdf` or `@cv.docx` in Step 5.

Compare the two input formats in Antigravity:

| Criterion | Lattes XML | PDF or DOCX (`cv.pdf` / `cv.docx`) |
| :--- | :--- | :--- |
| **Data accuracy** | **Maximum.** Fields arrive structured in XML tags, including Digital Object Identifiers (DOIs), years, institutions, Open Researcher and Contributor ID (ORCID), and software. | **Good.** Works well for professional resumes, though multi-column layouts may need extra manual review. |
| **Privacy** | Contains private records (tax ID, address, family details). Requires `.gitignore` and review. | Depends on document contents. Always keep the file inside `.gitignore`. |

To export your Lattes XML:

1. Open `lattes.cnpq.br` and sign in (**Atualizar currículo**).
2. On the left sidebar (**Menu secundário**), click **Exportar**, choose **XML**, and click **Confirmar**.
3. Extract the downloaded `.zip`, rename the file to `curriculo.xml`, and move it into `~/portfolio-demo`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/004a.png" alt="Exportar button in the left sidebar (Menu secundário) of the Lattes Platform" width="1436" height="832" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The Exportar button on the left sidebar (Menu secundário) of the Lattes Platform.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/004.png" alt="XML export dialog on the Lattes Platform" width="1196" height="805" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Lattes Platform export dialog with the XML format selected.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/005.png" alt="portfolio-demo folder containing AGENTS.md, curriculo.xml, and README.md" width="1310" height="537" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Extracted Lattes XML placed inside <code>portfolio-demo</code> alongside <code>AGENTS.md</code> and <code>README.md</code>.</figcaption>
</figure>

Before moving on, verify that Git ignores your CV file:

```bash
git status --short
```

The output must be **empty**. When `curriculo.xml` (or `cv.pdf` / `cv.docx`) does not appear, `.gitignore` is working correctly.

---

## Step 5: Open the Project in Antigravity and Generate the Portfolio

The Google Antigravity home screen does not show a classic *Open Folder* button on the sidebar. To attach your folder:

1. In the bottom prompt bar, click **`Sem projeto ⌄`** → **`Novo projeto`** and select `portfolio-demo`.
2. *(Optional)* At the bottom-right corner of the prompt box, click the shield icon (**Permissões locais**). Switch from **Automático** to **Solicitar revisão** if you want to approve every agent action manually.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/006.png" alt="Project selector menu on the bottom bar of Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Sem projeto</strong> menu on Antigravity's bottom bar used to add the <code>portfolio-demo</code> folder.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/007.png" alt="Local permission modes in Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Local permissions menu showing <strong>Solicitar revisão</strong>, <strong>Automático</strong>, and <strong>Turbo</strong> modes.</figcaption>
</figure>

With the project selected, paste and send the prompt below *(replace `@curriculo.xml` with `@cv.pdf` or `@cv.docx` if needed)*:

```text
Leia o @AGENTS.md e o arquivo @curriculo.xml desta pasta.
Crie um portfólio pessoal e acadêmico responsivo usando apenas HTML5, CSS3 e JavaScript puro (sem frameworks, sem Node/npm e sem build).

Arquivos a criar:
- index.html
- style.css
- script.js

Seções obrigatórias:
1. Apresentação (nome, titulação/cargo, resumo curto e links públicos)
2. Formação Acadêmica e Experiência
3. Principais Publicações ou Projetos (em cards limpos)
4. Áreas de Atuação / Habilidades
5. Contato (e-mail profissional, Lattes, ORCID, LinkedIn, GitHub)

Requisitos:
- Layout limpo, legível e adaptado para computador e celular.
- Botão para alternar entre modo claro e escuro no script.js.
- Não inclua dados sensíveis (CPF, endereço, telefone pessoal).
- Não altere README.md nem .gitignore.
- Ao finalizar, liste os arquivos criados.
```

The agent reads `AGENTS.md`, extracts public records from the CV, generates the three files, and runs structure and privacy checks.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/008.png" alt="Prompt execution inside Google Antigravity" width="1398" height="899" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Antigravity agent reading <code>AGENTS.md</code> and <code>curriculo.xml</code> to generate the portfolio files.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/009.png" alt="Final summary from Antigravity listing generated files" width="1894" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Final verification summary from Antigravity and the local folder with <code>index.html</code>, <code>style.css</code>, and <code>script.js</code>.</figcaption>
</figure>

---

## Step 6: Test Locally Before Publishing

Because the site has no server or build step, open `index.html` directly in your browser. Double-click it in your file manager or run `xdg-open index.html` on Linux.

Verify three items before publishing:

1. No sensitive data appears anywhere in the text (tax ID, home address, or personal phone number);
2. External links work properly (Lattes, ORCID, LinkedIn, GitHub, and DOIs);
3. The light/dark mode toggle and mobile layout render cleanly on narrow screens.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/010.png" alt="Academic portfolio opened locally in a web browser" width="1894" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Academic portfolio opened directly in the browser via <code>file://</code> before pushing to GitHub.</figcaption>
</figure>

---

## Step 7: Push the Code to GitHub

Even though the agent can run Git commands, **perform the final check and push manually**. Inspect the staged candidates first:

```bash
git status --short
```

Only `index.html`, `script.js`, and `style.css` should appear—never your CV file. With a clean status, commit and push:

```bash
git add index.html style.css script.js
git commit -m "feat: portfólio acadêmico em HTML puro criado com Antigravity"
git push -u origin HEAD
```

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/011.png" alt="Terminal showing git status, commit, and push" width="1102" height="528" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Check with <code>git status --short</code> followed by commit and push on the checkpoint branch.</figcaption>
</figure>

Next, open and merge a Pull Request from the terminal to bring the files into `main`:

```bash
gh pr create --fill && gh pr merge --merge --delete-branch
```

That command creates the Pull Request, merges it into `main`, and removes the temporary checkpoint branch. The repository is now ready for deployment.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/012.png" alt="Terminal showing Pull Request creation and merge" width="1106" height="576" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Pull Request creation and merge into <code>main</code> with automatic cleanup of the temporary branch.</figcaption>
</figure>

---

## Step 8: Deploy for Free on Vercel

With the files on `main` in GitHub, deploying to **Vercel** takes under two minutes:

1. Go to [vercel.com](https://vercel.com), click **Sign Up**, and choose **Continue with GitHub**.

2. During onboarding, select **Personal Projects** and the free **Hobby** plan.

3. Under **Import Git Repository**, click **Install** to connect Vercel to your GitHub account. *(Tip: choose **Only select repositories** to grant access strictly to `portfolio-demo`.)*

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/013.png" alt="Vercel GitHub App permission selection screen" width="798" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Installation and repository permission screen for the Vercel GitHub App.</figcaption>
   </figure>

4. Find `portfolio-demo` in the list and click **Import**.

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/014.png" alt="Importing the portfolio-demo repository in Vercel" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Import Git Repository</strong> list on Vercel with <code>portfolio-demo</code> ready to import.</figcaption>
   </figure>

5. On the **New Project** screen, leave *Application Preset* set to **Other** (no build command) and click **Deploy**.

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/015.png" alt="New Project configuration on Vercel with preset Other" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>New Project</strong> screen configured with <em>Application Preset: Other</em> to serve static HTML/CSS/JS without a build step.</figcaption>
   </figure>

6. If Vercel asks to verify your identity on the first deploy (*Verify Your Identity*), click **Send Code** and enter the 6-digit code sent to your email.

Within seconds, the site goes live with automatic HTTPS and a public `.vercel.app` URL. From then on, every push to `main` redeploys the portfolio automatically.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/016.png" alt="Deployed to Production screen on Vercel showing the live portfolio" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Deployed to Production</strong> confirmation on Vercel with a preview of the live portfolio.</figcaption>
</figure>

---

## Models, Permissions, and Quota in Antigravity

Before building larger pages or running many revisions, check three Antigravity settings that balance quality, safety, and quota.

Under `Configurações → Modelos` (*Settings → Models*), you separate the **Orchestrator model** from the **Executor model**. The orchestrator plans the task, defines the design, and reviews the result. The faster executor searches, edits, and validates files. For a simple static portfolio, a lightweight executor saves quota without hurting code clarity.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/017.png" alt="Model configuration screen in Google Antigravity showing Orchestrator and Executor models" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Configurações → Modelos</strong> panel in Antigravity for choosing the orchestrator model, executor model, and optional API keys.</figcaption>
</figure>

**Local permissions** offer the three modes shown in Step 5: **Solicitar revisão** (ask for review), **Automático** (automatic sandbox), and **Turbo**. The first mode requires explicit approval before sensitive actions. Automatic mode lets the agent run safe commands inside the sandbox. Turbo runs commands without restrictions and belongs only in disposable environments. Beginners should stick to **Solicitar revisão** or **Automático**.

Under `Configurações → Uso` (*Settings → Usage*), you can track both the **weekly remaining limit** and the **5-hour remaining limit**, and control overage credits. Generating this entire portfolio consumed a small fraction of the 5-hour window.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/018.png" alt="Usage panel in Google Antigravity showing weekly and 5-hour remaining limits" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">The <strong>Configurações → Uso</strong> panel showing the active plan, weekly remaining limit, and 5-hour remaining limit.</figcaption>
</figure>

---

## Essential Guardrails When Using *Vibe Coding*

Building projects with natural language saves hours, but human judgment still matters. Five habits prevent the most common mistakes:

1. Protect sensitive files with `.gitignore`. List `curriculo.xml`, PDFs with personal IDs or addresses, and `.env` files before pushing to a public repository. Always double-check with `git status --short`.
2. Create Git checkpoint branches before letting an agent edit files. If anything breaks, one command restores the clean state.
3. Review `index.html` in the browser like a human editor. Check paper titles, institutions, dates, DOIs, and external links, because AI agents can summarize or truncate details silently.
4. Keep a short `AGENTS.md` to prevent unnecessary complexity. Without explicit rules, models often install heavy frameworks and dozens of dependencies for simple tasks.
5. Keep `git commit` and `git push` under human control. Let the agent speed up drafting and local checks, then inspect and push manually.

---

## Alternative: Deploy Directly on GitHub Pages

If you prefer keeping everything inside GitHub without creating a Vercel account, the same repository works on **GitHub Pages**. Enable the feature under *Settings → Pages*.

The full walkthrough is available in **[How to publish a static site on GitHub Pages](/post/ghpages/)** *(in Portuguese)*.

---

## Updating Your Portfolio Later

When you publish a new paper or change roles on Lattes, you do not need to rebuild from scratch. Replace `curriculo.xml` (or `cv.pdf`/`cv.docx`) in the local folder, open the project in Antigravity, and ask the agent to update only the new sections. After testing locally, run `git commit` and `git push` to `main`. The updated site goes live within seconds.

---

## Further Reading and References

To explore AI coding agents, *vibe coding* practices, and the tools used in this guide:

- **[Official Google Antigravity documentation (Portuguese)](https://antigravity.google/docs/getting-started/?hl=pt-br)** covers setup on Linux, Windows, and macOS, shortcuts, slash commands, and verification habits.
- **[Google Antigravity features overview](https://antigravity.google/docs/features/)** details each surface: desktop app, CLI, IDE (Integrated Development Environment) extensions, built-in browser, permissions, and sandbox.
- **[The open `agents.md` standard](https://agents.md/)** provides the specification and real examples of `AGENTS.md` files for guiding coding agents across projects.
- **[Vibe engineering — Simon Willison](https://simonwillison.net/2025/Oct/7/vibe-engineering/)** explains how to pair *vibe coding* speed with software engineering habits such as Git version control, planning, manual review, and preview environments.
- **[Agentic Engineering Patterns — Simon Willison](https://simonwillison.net/guides/agentic-engineering-patterns/)** catalogs patterns and anti-patterns for working with coding agents and explains why code quality still depends on method and review.

---

> **Transparency note:** I executed the Linux walkthrough, GitHub and Vercel tests, and final technical review of this guide. AI tools (Google Gemini and Google Antigravity) supported text drafting, structure, the visual flowchart, editorial review, and English translation.
