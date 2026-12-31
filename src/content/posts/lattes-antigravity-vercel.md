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

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/fluxograma.png" alt="Fluxograma completo em 8 passos: do Currículo Lattes ao portfólio publicado gratuitamente na Vercel ou GitHub Pages" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Visão geral do fluxo de trabalho completo em 8 passos: preparação do ambiente, blindagem de privacidade, geração com Antigravity e publicação gratuita.</figcaption>
</figure>

---

## O que você vai precisar

- Uma conta gratuita no **GitHub**;
- Uma conta **Google** (funciona normalmente no plano gratuito do Antigravity);
- Uma conta gratuita na **Vercel** *(opcional — necessária apenas se você escolher publicar pela Vercel; se preferir usar o GitHub Pages, basta a conta do GitHub)*;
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

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/001.png" alt="Terminal com GitHub CLI instalado e autenticado" width="823" height="575" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Instalação do GitHub CLI (<code>gh</code>) e autenticação concluída via navegador no terminal.</figcaption>
</figure>

---

## Passo 2: Instalar o Google Antigravity

Baixe o instalador oficial do **Google Antigravity** para o seu sistema operacional. Em distribuições baseadas em Debian/Ubuntu (como Pop!_OS), a opção recomendada é instalar via repositório APT oficial (copiando o bloco de comandos da página de download) ou via pacote `.deb`/`.AppImage`. No Windows, basta executar o instalador padrão.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/002.png" alt="Tela inicial de boas-vindas do Google Antigravity com opção Continue with Google" width="1917" height="989" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela inicial do Google Antigravity após a instalação, pronta para login com conta Google.</figcaption>
</figure>

Ao abrir o aplicativo pela primeira vez:

1. Clique em **Continue with Google** e faça login com sua conta.
2. Caso o aplicativo solicite verificação de conta (**Verify**), clique no botão, conclua a autenticação no navegador e clique em **Try again** no Antigravity.
3. Na tela **Select plan**, clique em **Next**.

> **Nota sobre o plano gratuito:** no print abaixo aparece o plano *Google AI Pro* porque a conta utilizada possui assinatura ativa. Se você usar uma **conta Google gratuita**, a tela exibirá o plano pessoal gratuito, mas o fluxo e o resultado são exatamente os mesmos — criar um portfólio em HTML/CSS/JS puro cabe com folga na cota gratuita.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/003.png" alt="Tela Select plan do Google Antigravity" width="1390" height="886" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela <strong>Select plan</strong> exibida no primeiro acesso ao Google Antigravity.</figcaption>
</figure>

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

### O que é o `AGENTS.md` (e boas práticas para criar o seu)

O **`AGENTS.md`** é um arquivo de texto em Markdown que funciona como um **"manual de instruções e regras"** para agentes de IA (como o Google Antigravity). Em vez de repetir as mesmas restrições em toda mensagem no chat — como qual tecnologia usar, o idioma do site ou quais dados privados devem ficar de fora —, você registra essas diretrizes uma única vez nesse arquivo na raiz do projeto.

Algumas boas práticas para escrever um bom `AGENTS.md`:

- **Seja curto e direto:** arquivos muito longos ocupam contexto e fazem o agente ignorar regras no meio do caminho. Prefira listas objetivas.
- **Deixe explícito o que *não* fazer:** restrições claras (*"não use frameworks"*, *"não altere `.gitignore`"*, *"não faça `git push`"*) evitam exageros e alucinações.
- **Separe regras fixas de tarefas pontuais:** o `AGENTS.md` guarda o que vale para o projeto inteiro (stack, idioma, privacidade); o pedido específico vai no chat.
- **Diga como validar o resultado:** inclua comandos de teste, build ou checagens simples que o agente deve rodar antes de encerrar.
- **Use uma IA como tutora:** na dúvida sobre como adaptar o `AGENTS.md` para outro tipo de projeto, descreva o que você quer construir para uma IA (como o próprio Gemini) e peça para ela gerar o arquivo sob medida antes de começar.

Para se aprofundar no formato e ver exemplos oficiais usados em projetos reais, consulte a documentação do padrão aberto em **[agents.md](https://agents.md/)**.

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
2. Na barra lateral esquerda (**Menu secundário**), clique no ícone **Exportar** → selecione **XML** → clique em **Confirmar**.
3. Descompacte o `.zip` baixado, renomeie o arquivo para `curriculo.xml` e mova-o para dentro de `~/portfolio-demo`.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/004a.png" alt="Botão Exportar na barra lateral esquerda (Menu secundário) da Plataforma Lattes" width="1436" height="832" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Botão Exportar na barra lateral esquerda (Menu secundário) da Plataforma Lattes.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/004.png" alt="Tela de exportação XML na Plataforma Lattes" width="1196" height="805" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Janela de exportação da Plataforma Lattes com o formato XML selecionado.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/005.png" alt="Pasta portfolio-demo com AGENTS.md, curriculo.xml e README.md" width="1310" height="537" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Extração do arquivo XML do Lattes para a pasta <code>portfolio-demo</code> ao lado de <code>AGENTS.md</code> e <code>README.md</code>.</figcaption>
</figure>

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

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/006.png" alt="Seleção de projeto na barra inferior do Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Menu <strong>Sem projeto</strong> na barra inferior do Antigravity para adicionar a pasta <code>portfolio-demo</code>.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/007.png" alt="Opções de permissões locais no Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Menu de permissões locais exibindo os modos <strong>Solicitar revisão</strong>, <strong>Automático</strong> e <strong>Turbo</strong>.</figcaption>
</figure>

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

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/008.png" alt="Execução do prompt no Google Antigravity" width="1398" height="899" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Agente do Antigravity lendo <code>AGENTS.md</code> e <code>curriculo.xml</code> para gerar os arquivos do portfólio.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/009.png" alt="Resumo final do Antigravity com os arquivos gerados" width="1894" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Resumo final das verificações realizadas pelo Antigravity e pasta local com <code>index.html</code>, <code>style.css</code> e <code>script.js</code>.</figcaption>
</figure>

---

## Passo 6: Testar localmente antes de publicar

Como o site não usa servidor nem etapa de build, basta abrir o `index.html` diretamente no navegador (com duplo clique no gerenciador de arquivos ou, no Linux, rodando `xdg-open index.html` no terminal).

Confira três pontos importantes:

1. Se nenhum dado sensível (CPF, endereço, telefone pessoal) apareceu no texto;
2. Se os links externos (Lattes, ORCID, LinkedIn, GitHub, DOIs) estão corretos;
3. Se o botão de modo claro/escuro e o layout em tela estreita (celular) estão funcionando bem.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/010.png" alt="Portfólio acadêmico aberto localmente no navegador" width="1894" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Portfólio acadêmico aberto diretamente no navegador via <code>file://</code> antes do envio ao GitHub.</figcaption>
</figure>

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

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/011.png" alt="Terminal exibindo git status, commit e push" width="1102" height="528" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Conferência com <code>git status --short</code> seguida de commit e push na branch de checkpoint.</figcaption>
</figure>

Agora leve os arquivos da branch de checkpoint para a branch principal `main` abrindo e mesclando o Pull Request diretamente pelo terminal:

```bash
gh pr create --fill && gh pr merge --merge --delete-branch
```

Esse comando cria o Pull Request, aprova a mesclagem na `main` e apaga a branch temporária de checkpoint, deixando o repositório pronto para o deploy.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/012.png" alt="Terminal exibindo criação e merge do Pull Request" width="1106" height="576" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Criação e merge do Pull Request na branch <code>main</code> com remoção automática da branch temporária.</figcaption>
</figure>

---

## Passo 8: Publicar gratuitamente na Vercel

Com os arquivos na branch `main` do GitHub, publicar na **Vercel** leva menos de dois minutos:

1. Acesse [vercel.com](https://vercel.com), clique em **Sign Up** e escolha **Continue with GitHub**.

2. No onboarding, selecione **Personal Projects** e o plano gratuito **Hobby**.

3. Em **Import Git Repository**, clique em **Install** para conectar o aplicativo da Vercel ao seu GitHub. *(Dica: você pode autorizar todos os repositórios ou marcar **Only select repositories** e liberar apenas o `portfolio-demo`.)*

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/013.png" alt="Tela de permissões da Vercel no GitHub" width="798" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela de instalação e escolha de permissões do aplicativo da Vercel na conta GitHub.</figcaption>
   </figure>

4. Localize `portfolio-demo` na lista e clique em **Import**.

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/014.png" alt="Importação do repositório portfolio-demo na Vercel" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Lista <strong>Import Git Repository</strong> na Vercel com o repositório <code>portfolio-demo</code> pronto para importação.</figcaption>
   </figure>

5. Na tela **New Project**, mantenha o *Application Preset* em **Other** (sem comandos de build) e clique em **Deploy**.

   <figure class="my-6 border border-linha bg-papel-ficha p-2">
     <img src="/post/lattes-antigravity-vercel/015.png" alt="Configuração de novo projeto na Vercel com preset Other" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
     <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela <strong>New Project</strong> configurada com <em>Application Preset: Other</em> para publicar HTML/CSS/JS estático sem build.</figcaption>
   </figure>

6. Se a Vercel solicitar confirmação de identidade no primeiro deploy (*Verify Your Identity*), clique em **Send Code** e digite o código de 6 dígitos enviado ao seu e-mail.

Em poucos segundos o site entra no ar com HTTPS automático e um link público `.vercel.app`. A partir daí, qualquer atualização futura enviada para a branch `main` no GitHub atualiza o portfólio automaticamente.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/016.png" alt="Tela Deployed to Production na Vercel com o portfólio no ar" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Confirmação <strong>Deployed to Production</strong> na Vercel com prévia do portfólio publicado em produção.</figcaption>
</figure>

---

## Modelos, permissões e consumo de cota no Antigravity

Antes de sair gerando páginas maiores ou iterando dezenas de ajustes, vale conhecer três configurações do Google Antigravity que ajudam a equilibrar qualidade, segurança e uso de cota:

- **Escolha de modelos (`Configurações → Modelos`):** o Antigravity permite configurar separadamente o **Modelo orquestrador** (que planeja a tarefa, decide o design e revisa o resultado) e o **Modelo executor** (mais rápido e econômico, responsável por pesquisar, editar e validar arquivos). Para um portfólio estático simples, manter um executor ágil economiza cota sem perder clareza no código.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/017.png" alt="Tela de configuração de modelos no Google Antigravity mostrando Modelo orquestrador e Modelo executor" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Painel <strong>Configurações → Modelos</strong> no Antigravity, onde se escolhe o modelo orquestrador, o modelo executor e chaves de API opcionais.</figcaption>
</figure>

- **Permissões locais (`Solicitar revisão`, `Automático` e `Turbo`):** conforme visto no Passo 5, o modo **Solicitar revisão** exige sua aprovação explícita antes de ações sensíveis; o **Automático** deixa o agente decidir comandos seguros dentro do sandbox; e o **Turbo** executa comandos sem restrições (use apenas em ambientes totalmente descartáveis). Para quem está começando, **Solicitar revisão** ou **Automático** oferecem o melhor equilíbrio.
- **Consumo de cota (`Configurações → Uso`):** nesse painel você acompanha em tempo real o **limite semanal restante** e o **limite de 5 horas restante**, além de controlar se deseja ou não ativar uso excedente de créditos. Na prática, gerar este portfólio inteiro consumiu apenas uma pequena fração da janela de 5 horas.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/018.png" alt="Painel Uso no Google Antigravity exibindo limite semanal restante e limite de 5 horas restante" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Painel <strong>Configurações → Uso</strong> mostrando o plano ativo, o limite semanal restante e o limite de 5 horas restante.</figcaption>
</figure>

---

## Cuidados essenciais ao usar *vibe coding*

Construir projetos completos em linguagem natural economiza horas, mas continua exigindo critério técnico de quem assina o código. Cinco cuidados evitam quase todos os sustos:

1. **Proteja dados sensíveis com `.gitignore`:** nunca coloque `curriculo.xml`, PDFs com CPF/endereço ou arquivos `.env` em um repositório público sem listá-los antes no `.gitignore` e conferir `git status --short`.
2. **Crie branches de checkpoint no Git:** abra uma branch dedicada antes de deixar o agente editar arquivos; se algo desandar, você volta ao estado limpo com um único comando.
3. **Revise links e dados como editor humano:** abra o `index.html` no navegador e confira títulos de artigos, instituições, datas, DOIs e links externos — agentes de IA podem resumir ou truncar informações importantes sem perceber.
4. **Evite complexidade desnecessária com `AGENTS.md`:** sem regras explícitas, modelos tendem a instalar frameworks pesados e dezenas de dependências para tarefas simples; um `AGENTS.md` curto trava a arquitetura no essencial.
5. **Mantenha o controle humano no `git commit` e no `git push`:** deixe o agente acelerar a escrita e os testes locais, mas faça você mesmo a conferência final e o envio para o repositório remoto.

---

## Alternativa: publicar direto no GitHub Pages

Se você preferir manter tudo dentro do GitHub sem criar conta na Vercel, o mesmo repositório funciona perfeitamente no **GitHub Pages** — basta ativá-lo em *Settings → Pages*.

Se quiser ver esse caminho em detalhes, já publiquei um guia passo a passo aqui no blog: **[Como publicar um site estático no GitHub Pages](/post/ghpages/)**.

---

## Como atualizar o portfólio no futuro

Quando você publicar um novo artigo ou mudar de vínculo no Lattes, não precisa refazer nada do zero: basta substituir o `curriculo.xml` (ou `cv.pdf`/`cv.docx`) na pasta local, abrir o projeto no Antigravity e pedir para ele atualizar apenas as seções novas. Depois de testar localmente, um `git commit` e `git push` na `main` coloca a versão nova no ar em segundos.

---

## Para saber mais e referências

Se você quiser se aprofundar no uso de agentes de IA para programação, boas práticas de *vibe coding* e recursos oficiais das ferramentas usadas neste tutorial, vale consultar:

- **[Documentação oficial do Google Antigravity (em português)](https://antigravity.google/docs/getting-started/?hl=pt-br):** guia oficial de primeiros passos, instalação no Linux/Windows/macOS, atalhos, comandos de barra e práticas recomendadas (ciclos de verificação, arquivos de regras e pontos de verificação).
- **[Visão geral dos recursos do Google Antigravity](https://antigravity.google/docs/features/):** detalhamento das superfícies (App desktop, CLI, extensões de IDE e navegador integrado), permissões e sandbox.
- **[Padrão aberto `agents.md`](https://agents.md/):** especificação e exemplos reais de como estruturar arquivos `AGENTS.md` para orientar agentes de código em projetos de diferentes tamanhos.
- **[Vibe engineering — Simon Willison](https://simonwillison.net/2025/Oct/7/vibe-engineering/):** excelente leitura sobre como combinar a velocidade do *vibe coding* com práticas clássicas de engenharia de software (controle de versão no Git, planejamento prévio, revisão manual e ambientes de preview).
- **[Agentic Engineering Patterns — Simon Willison](https://simonwillison.net/guides/agentic-engineering-patterns/):** guia prático de padrões e antipadrões ao trabalhar com agentes de código, reforçando por que escrever código ficou barato, mas manter código bom ainda exige revisão e método.

---

> **Nota de transparência:** a execução prática no ambiente Linux, os testes no GitHub e na Vercel e a revisão técnica final deste guia foram feitos pelo autor. A redação, a estruturação do texto e o fluxograma visual contaram com apoio de ferramentas de Inteligência Artificial (Google Gemini e Google Antigravity).
