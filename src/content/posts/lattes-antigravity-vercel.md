---
title: 'Como transformar seu Currículo Lattes em um portfólio gratuito com Google Antigravity e Vercel'
slug: lattes-antigravity-vercel
date: '2026-12-30'
lang: pt-BR
kind: technical-note
math: false
featured: false
summary: Passo a passo completo para converter o XML do Currículo Lattes (ou seu CV em PDF/DOCX) em um site acadêmico responsivo usando HTML puro, Git, Google Antigravity e deploy gratuito na Vercel.
tags:
- lattes
- portfolio
- antigravity
- ia
- git
- vercel
- github
---

O Currículo Lattes é indispensável na vida acadêmica brasileira, mas está longe de ser um bom cartão de visitas visual fora da universidade. Ao mesmo tempo, muitos professores, pesquisadores e estudantes travam na hora de criar um site próprio por acharem que precisam dominar frameworks complexos, instalar Node.js ou pagar hospedagem.

Neste tutorial, vou mostrar como sair do **zero** — usando apenas o arquivo `curriculo.xml` exportado do Lattes (ou um currículo comum em PDF/DOCX), o **Google Antigravity** e a **Vercel** — para colocar no ar um portfólio acadêmico responsivo, com modo claro/escuro e custo zero, feito em **HTML5, CSS3 e JavaScript puro**.

Você pode conferir o resultado final gerado exatamente com este passo a passo em:
- **Site no ar:** [portfolio-demo-pi-steel.vercel.app](https://portfolio-demo-pi-steel.vercel.app/)
- **Repositório no GitHub:** [github.com/phdgrando/portfolio-demo](https://github.com/phdgrando/portfolio-demo)

---

## TL;DR — A receita de bolo em um fluxograma

```text
[1. Preparar ambiente]   Instalar Git + GitHub CLI (gh) + Google Antigravity
          │
          ▼
[2. Criar repositório]   Criar repo no GitHub + abrir branch de segurança (checkpoint)
          │
          ▼
[3. Blindar privacidade] Criar .gitignore (ignora o CV) + AGENTS.md (regras)
          │
          ▼
[4. Preparar currículo]  Baixar curriculo.xml (ou usar cv.pdf / cv.docx) na pasta
          │
          ▼
[5. Gerar o portfólio]   Abrir pasta no Antigravity + rodar prompt (HTML/CSS/JS)
          │
          ▼
[6. Testar localmente]   Abrir index.html no navegador + conferir dados e links
          │
          ▼
[7. Subir no GitHub]     git commit + push + merge do Pull Request na branch main
          │
          ▼
[8. Publicar grátis]     Importar repositório na Vercel (ou ativar GitHub Pages)
          │
          ▼
   [Portfólio no ar!]
```

---

## O que você vai precisar

- Uma conta gratuita no **GitHub**;
- Uma conta **Google** (funciona normalmente no plano gratuito do Antigravity);
- Seu **Currículo Lattes** exportado em XML — ou seu currículo profissional em **PDF** ou **DOCX**;
- Um computador com Linux, Windows ou macOS.

> **Aviso sobre o sistema operacional:** este tutorial foi executado na prática no **Linux** (Debian, com comandos idênticos para Ubuntu e Pop!_OS). Se você usa **Windows** (ou macOS), podem ocorrer pequenas modificações na forma de instalar os programas (usando instaladores `.exe` ou `winget` em vez de `apt`) e nos comandos de terminal (usando PowerShell ou Git Bash), mas a **ideia, a ordem das etapas e o resultado final são exatamente os mesmos**.

---

## Passo 1: Instalar e configurar o Git e o GitHub CLI

Para versionar o código e enviá-lo ao GitHub sem precisar lidar com senhas ou tokens manuais, instale o `git` e o `gh` (GitHub CLI). No Linux (Debian/Ubuntu/Pop!_OS):

```bash
sudo apt update && sudo apt install -y git gh
git --version
```

*(No Windows, basta baixar e instalar o [Git for Windows](https://git-scm.com/) e o [GitHub CLI](https://cli.github.com/), ou rodar `winget install Git.Git GitHub.cli` no PowerShell.)*

Em seguida, configure seu nome, e-mail e o nome padrão da branch principal:

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
git config --global init.defaultBranch main
```

Agora autentique o terminal na sua conta do GitHub:

```bash
gh auth login
```

Selecione a sequência: **GitHub.com → HTTPS → Yes (Authenticate Git) → Login with a web browser**. O terminal exibirá um código de confirmação para você colar no navegador.

![Terminal com GitHub CLI instalado e autenticado](/post/lattes-antigravity-vercel/001.png)

---

## Passo 2: Instalar o Google Antigravity

Baixe o instalador oficial do **Google Antigravity** para o seu sistema operacional. Em distribuições baseadas em Debian/Ubuntu (como Pop!_OS), a opção recomendada é instalar via repositório APT oficial (copiando o bloco de comandos da página de download) ou via pacote `.deb`/`.AppImage`. No Windows, basta executar o instalador padrão.

![Tela inicial de boas-vindas do Google Antigravity com opção Continue with Google](/post/lattes-antigravity-vercel/002.png)

Ao abrir o aplicativo pela primeira vez:

1. Clique em **Continue with Google** e faça login com sua conta.
2. Caso o aplicativo solicite verificação de conta (**Verify**), clique no botão, conclua a autenticação no navegador e clique em **Try again** no Antigravity.
3. Na tela **Select plan**, clique em **Next**.

> **Nota sobre o plano gratuito:** no print abaixo aparece o plano *Google AI Pro* porque a conta utilizada possui assinatura ativa. Se você usar uma **conta Google gratuita**, a tela exibirá o plano pessoal gratuito, mas o fluxo e o resultado são exatamente os mesmos — criar um portfólio em HTML/CSS/JS puro cabe com folga na cota gratuita.

![Tela Select plan do Google Antigravity](/post/lattes-antigravity-vercel/003.png)

---

## Passo 3: Criar o repositório, o `.gitignore` e o `AGENTS.md`

Com o `gh` autenticado, crie o repositório público no GitHub e clone a pasta para o seu computador em um único comando:

```bash
cd ~
gh repo create portfolio-demo --public --add-readme --clone
cd portfolio-demo
```

Antes de colocar o currículo na pasta ou acionar qualquer agente de IA, vamos criar uma **branch de segurança (checkpoint)** e dois arquivos de texto simples na raiz da pasta `portfolio-demo`:

- **`.gitignore`**: lista os arquivos que o Git deve ignorar completamente — é o que impede que o `curriculo.xml` (ou seu `cv.pdf`/`cv.docx` com dados privados) suba por acidente para o GitHub.
- **`AGENTS.md`**: funciona como um "manual de regras" do projeto. Em vez de repetir restrições a cada mensagem no chat, você escreve as regras uma vez nesse arquivo (em maiúsculas) e pede para o Antigravity segui-las.

### Como criar esses dois arquivos

Você pode criar o `.gitignore` e o `AGENTS.md` de duas formas:

**Opção A — Manualmente (mais fácil no Windows ou sem terminal):**
1. Abra a pasta `portfolio-demo` no seu gerenciador de arquivos.
2. Crie um arquivo de texto comum (usando o Bloco de Notas, Mousepad, VS Code ou qualquer editor simples) com o nome exato **`.gitignore`** e cole o conteúdo abaixo:

```text
curriculo.xml
cv.pdf
cv.docx
curriculo.txt
```

3. Crie um segundo arquivo de texto na mesma pasta com o nome exato **`AGENTS.md`** (atenção às letras maiúsculas e à extensão `.md`) e cole este conteúdo:

```markdown
# Regras do Projeto
- Stack: apenas HTML5, CSS3 e JavaScript puro (sem frameworks, sem Astro, sem Node/npm, sem build).
- Hospedagem: estática na raiz `/`.
- Idioma: Português do Brasil (`pt-BR`).
- Privacidade: nunca incluir CPF, RG, telefone pessoal ou endereço residencial presentes no currículo.
- Arquivos finais: `index.html`, `style.css` e `script.js`.
```

**Opção B — Direto pelo terminal (Linux, macOS ou Git Bash):**
Se preferir fazer tudo em um único bloco no terminal (já criando a branch de segurança):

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

### Salvar o ponto de segurança (checkpoint)

Se você criou os arquivos manualmente, rode primeiro `git checkout -b "checkpoint/antigravity"`. Em seguida, salve esse estado inicial no Git:

```bash
git add .gitignore AGENTS.md
git commit -m "checkpoint: pre-antigravity"
```

Esse hábito simples evita dois problemas comuns: vazar dados sensíveis em repositórios públicos e perder o controle do que a IA alterou.

---

## Passo 4: Preparar o seu currículo (XML do Lattes, PDF ou DOCX)

Embora este tutorial use o **XML do Lattes**, você também pode usar um currículo comum em **PDF** (`cv.pdf`) ou **Word** (`cv.docx`) — ótimo para quem está fora da academia ou prefere partir de um currículo profissional tradicional. Basta salvar o arquivo na pasta `portfolio-demo`, garantir que o nome dele esteja no `.gitignore` e citar `@cv.pdf` ou `@cv.docx` no prompt do Passo 5.

Veja a diferença entre os formatos para o Antigravity:

| Critério | XML do Lattes | PDF ou DOCX (`cv.pdf` / `cv.docx`) |
| :--- | :--- | :--- |
| **Precisão dos dados** | **Máxima** — tudo vem estruturado em tags (DOIs, anos, instituições, ORCID, softwares). | Boa — funciona muito bem para currículos profissionais, mas formatações em colunas podem exigir uma revisão extra. |
| **Privacidade** | Contém dados privados (CPF, endereço, filiação). Exige `.gitignore` e revisão. | Depende do que você colocou no documento (mantenha no `.gitignore` do mesmo jeito). |

Para baixar o XML do Lattes:

1. Acesse `lattes.cnpq.br` e entre na área logada (**Atualizar currículo**).
2. No menu superior, clique em **Exportar** → selecione **XML** → clique em **Confirmar**.
3. Descompacte o `.zip` baixado, renomeie o arquivo para `curriculo.xml` e mova-o para dentro de `~/portfolio-demo`.

![Tela de exportação XML na Plataforma Lattes](/post/lattes-antigravity-vercel/004.png)

![Pasta portfolio-demo com AGENTS.md, curriculo.xml e README.md](/post/lattes-antigravity-vercel/005.png)

Antes de avançar, confirme no terminal que o Git está ignorando o arquivo do seu currículo:

```bash
git status --short
```

A saída precisa estar **vazia**. Se o `curriculo.xml` (ou `cv.pdf` / `cv.docx`) não apareceu, o `.gitignore` está funcionando corretamente.

---

## Passo 5: Abrir o projeto no Antigravity e gerar o portfólio

Na tela inicial do Google Antigravity, não há um botão clássico *Open Folder* na barra lateral. Para abrir sua pasta:

1. Na caixa de prompt na parte inferior, clique em **`Sem projeto ⌄`** → **`Novo projeto`** e selecione a pasta `portfolio-demo`.
2. *(Opcional)* No canto inferior direito da caixa de texto, clique no ícone de escudo (**Permissões locais**) se quiser trocar de **Automático** para **Solicitar revisão** e aprovar manualmente cada ação do agente.

![Seleção de projeto na barra inferior do Google Antigravity](/post/lattes-antigravity-vercel/006.png)

![Opções de permissões locais no Google Antigravity](/post/lattes-antigravity-vercel/007.png)

Com o projeto selecionado, cole o prompt abaixo e envie *(se estiver usando PDF ou Word, troque `@curriculo.xml` por `@cv.pdf` ou `@cv.docx`)*:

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

O agente vai ler o `AGENTS.md`, extrair os dados públicos do currículo, gerar os três arquivos e rodar validações de estrutura e privacidade.

![Execução do prompt no Google Antigravity](/post/lattes-antigravity-vercel/008.png)

![Resumo final do Antigravity com os arquivos gerados](/post/lattes-antigravity-vercel/009.png)

---

## Passo 6: Testar localmente antes de publicar

Como o site não usa servidor nem etapa de build, basta abrir o `index.html` diretamente no navegador (com duplo clique no gerenciador de arquivos ou, no Linux, rodando `xdg-open index.html` no terminal).

Confira três pontos importantes:
1. Se nenhum dado sensível (CPF, endereço, telefone pessoal) apareceu no texto;
2. Se os links externos (Lattes, ORCID, LinkedIn, GitHub, DOIs) estão corretos;
3. Se o botão de modo claro/escuro e o layout em tela estreita (celular) estão funcionando bem.

![Portfólio acadêmico aberto localmente no navegador](/post/lattes-antigravity-vercel/010.png)

---

## Passo 7: Enviar o código para o GitHub

Mesmo que o agente consiga rodar comandos Git, uma ótima prática é **você mesmo fazer a conferência e o envio**. No terminal, verifique o que será enviado:

```bash
git status --short
```

Devem aparecer apenas `index.html`, `script.js` e `style.css` — nunca o arquivo do seu currículo. Estando tudo limpo, faça o commit e o push:

```bash
git add index.html style.css script.js
git commit -m "feat: portfólio acadêmico em HTML puro criado com Antigravity"
git push -u origin HEAD
```

![Terminal exibindo git status, commit e push](/post/lattes-antigravity-vercel/011.png)

Agora leve os arquivos da branch de checkpoint para a branch principal `main` abrindo e mesclando o Pull Request diretamente pelo terminal:

```bash
gh pr create --fill && gh pr merge --merge --delete-branch
```

Esse comando cria o Pull Request, aprova a mesclagem na `main` e apaga a branch temporária de checkpoint, deixando o repositório pronto para o deploy.

![Terminal exibindo criação e merge do Pull Request](/post/lattes-antigravity-vercel/012.png)

---

## Passo 8: Publicar gratuitamente na Vercel

Com os arquivos na branch `main` do GitHub, publicar na **Vercel** leva menos de dois minutos:

1. Acesse [vercel.com](https://vercel.com), clique em **Sign Up** e escolha **Continue with GitHub**.
2. No onboarding, selecione **Personal Projects** e o plano gratuito **Hobby**.
3. Em **Import Git Repository**, clique em **Install** para conectar o aplicativo da Vercel ao seu GitHub. *(Dica: você pode autorizar todos os repositórios ou marcar **Only select repositories** e liberar apenas o `portfolio-demo`.)*

![Tela de permissões da Vercel no GitHub](/post/lattes-antigravity-vercel/013.png)

4. Localize `portfolio-demo` na lista e clique em **Import**.

![Importação do repositório portfolio-demo na Vercel](/post/lattes-antigravity-vercel/014.png)

5. Na tela **New Project**, mantenha o *Application Preset* em **Other** (sem comandos de build) e clique em **Deploy**.

![Configuração de novo projeto na Vercel com preset Other](/post/lattes-antigravity-vercel/015.png)

6. Se a Vercel solicitar confirmação de identidade no primeiro deploy (*Verify Your Identity*), clique em **Send Code** e digite o código de 6 dígitos enviado ao seu e-mail.

Em poucos segundos o site entra no ar com HTTPS automático e um link público `.vercel.app`. A partir daí, qualquer atualização futura enviada para a branch `main` no GitHub atualiza o portfólio automaticamente.

![Tela Deployed to Production na Vercel com o portfólio no ar](/post/lattes-antigravity-vercel/016.png)

---

## Alternativa: publicar direto no GitHub Pages

Se você preferir manter tudo dentro do GitHub sem criar conta na Vercel, o mesmo repositório funciona perfeitamente no **GitHub Pages** — basta ativá-lo em *Settings → Pages*.

Se quiser ver esse caminho em detalhes, já publiquei um guia passo a passo aqui no blog: **[Como publicar um site estático no GitHub Pages](/post/ghpages/)**.

---

## Como atualizar o portfólio no futuro

Quando você publicar um novo artigo ou mudar de vínculo no Lattes, não precisa refazer nada do zero: basta substituir o `curriculo.xml` (ou `cv.pdf`/`cv.docx`) na pasta local, abrir o projeto no Antigravity e pedir para ele atualizar apenas as seções novas. Depois de testar localmente, um `git commit` e `git push` na `main` coloca a versão nova no ar em segundos.
