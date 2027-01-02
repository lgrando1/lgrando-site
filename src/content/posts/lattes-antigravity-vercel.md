---
title: 'Como transformar seu Currículo Lattes em um portfólio gratuito com Google Antigravity e Vercel'
slug: lattes-antigravity-vercel
date: '2026-12-30'
lang: pt-BR
translationKey: lattes-antigravity-vercel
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

O Currículo Lattes é padrão na vida acadêmica brasileira, mas funciona mal como apresentação visual fora da universidade. Muitos professores, pesquisadores e estudantes adiam a criação de um site próprio porque associam essa tarefa a frameworks complexos, Node.js ou hospedagem paga.

Neste tutorial, construo um portfólio acadêmico do zero sem custo de hospedagem. O fluxo usa apenas o arquivo `curriculo.xml` exportado do Lattes (ou um currículo em PDF/DOCX), o **Google Antigravity** e a **Vercel**. O resultado final é um site responsivo, com modo claro/escuro, escrito em **HTML5, CSS3 e JavaScript puro**.

Você pode conferir o resultado gerado com este passo a passo em [portfolio-demo-pi-steel.vercel.app](https://portfolio-demo-pi-steel.vercel.app/) e o código-fonte em [github.com/phdgrando/portfolio-demo](https://github.com/phdgrando/portfolio-demo).

---

## Resumo visual do fluxo (TL;DR)

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/fluxograma.png" alt="Fluxograma completo em 8 passos: do Currículo Lattes ao portfólio publicado gratuitamente na Vercel ou GitHub Pages" width="2688" height="1512" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Visão geral do fluxo de trabalho completo em 8 passos: preparação do ambiente, blindagem de privacidade, geração com Antigravity e publicação gratuita.</figcaption>
</figure>

---

## O que você vai precisar

- Uma conta gratuita no **GitHub**;
- Uma conta **Google**, compatível com o plano gratuito do Antigravity;
- Uma conta gratuita na **Vercel**, opcional caso você prefira publicar direto no GitHub Pages;
- Seu **Currículo Lattes** exportado em XML, ou um currículo profissional em **PDF** ou **DOCX**;
- Um computador com Linux, Windows ou macOS.

> **Aviso sobre o sistema operacional:** executei este tutorial no **Linux** (Debian, com comandos idênticos no Ubuntu e no Pop!_OS). No **Windows** ou no **macOS**, podem ocorrer pequenas modificações na instalação dos programas (instaladores `.exe` ou `winget` em vez de `apt`) e nos comandos de terminal (PowerShell ou Git Bash). A ordem das etapas e o resultado final são exatamente os mesmos.

---

## Passo 1: Instalar e configurar o Git e o GitHub CLI

Instale o `git` e o `gh` (GitHub CLI, a interface de linha de comando do GitHub) para versionar o código sem digitar senhas ou tokens manuais. No Linux (Debian, Ubuntu ou Pop!_OS):

```bash
sudo apt update && sudo apt install -y git gh
git --version
```

*(No Windows, instale o [Git for Windows](https://git-scm.com/) e o [GitHub CLI](https://cli.github.com/), ou rode `winget install Git.Git GitHub.cli` no PowerShell.)*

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

Baixe o instalador oficial do **Google Antigravity** para o seu sistema operacional. Em distribuições baseadas em Debian ou Ubuntu (como o Pop!_OS), a opção recomendada é usar o repositório APT oficial da página de download ou o pacote `.deb`/`.AppImage`. No Windows, execute o instalador padrão.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/002.png" alt="Tela inicial de boas-vindas do Google Antigravity com opção Continue with Google" width="1917" height="989" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Tela inicial do Google Antigravity após a instalação, pronta para login com conta Google.</figcaption>
</figure>

Ao abrir o aplicativo pela primeira vez:

1. Clique em **Continue with Google** e faça login com sua conta.
2. Se o aplicativo solicitar verificação de conta (**Verify**), conclua a autenticação no navegador e clique em **Try again** no Antigravity.
3. Na tela **Select plan**, clique em **Next**.

> **Nota sobre o plano gratuito:** a captura de tela abaixo mostra o plano *Google AI Pro* porque a conta usada no teste possui assinatura ativa. Em uma **conta Google gratuita**, a tela exibe o plano pessoal gratuito. O fluxo e o resultado são os mesmos, e a cota gratuita atende à geração de um portfólio em HTML/CSS/JS puro.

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

Antes de colocar o currículo na pasta ou acionar um agente de inteligência artificial (IA), crie uma **branch de segurança (checkpoint)** e dois arquivos de texto na raiz de `portfolio-demo`:

- O `.gitignore` lista os arquivos que o Git deve ignorar. Ele impede que `curriculo.xml`, `cv.pdf` ou `cv.docx` subam por acidente para o GitHub com dados privados.
- O `AGENTS.md` guarda as regras fixas do projeto em formato Markdown. Em vez de repetir restrições a cada mensagem no chat, você registra as diretrizes uma única vez nesse arquivo e instrui o Antigravity a segui-las.

### Boas práticas para escrever o `AGENTS.md`

Um `AGENTS.md` bem definido evita que agentes de IA adicionem dependências desnecessárias ou ignorem limites de privacidade. Cinco práticas melhoram o resultado:

- Mantenha o arquivo curto e direto. Textos extensos ocupam contexto e fazem o agente ignorar regras no meio do caminho.
- Declare de forma explícita o que o agente *não* deve fazer, como evitar frameworks, preservar o `.gitignore` ou não executar `git push`.
- Registre no `AGENTS.md` apenas regras fixas do projeto (stack, idioma e privacidade) e envie os pedidos pontuais no chat.
- Inclua comandos simples de teste, build ou conferência que o agente deve rodar antes de encerrar.
- Quando precisar adaptar o arquivo para outro projeto, descreva o objetivo a uma IA (como o Gemini) e peça um rascunho inicial sob medida.

Para ver a especificação e exemplos reais usados em outros projetos, consulte a documentação do padrão aberto em **[agents.md](https://agents.md/)**.

### Como criar esses dois arquivos

Você pode criar o `.gitignore` e o `AGENTS.md` de duas maneiras:

**Opção A: criação manual (mais fácil no Windows ou sem terminal)**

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

**Opção B: criação pelo terminal (Linux, macOS ou Git Bash)**

Para criar a branch de segurança e os dois arquivos de uma vez no terminal, execute:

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

Esse checkpoint evita dois problemas comuns: vazar dados sensíveis em repositórios públicos e perder o controle do que a IA alterou.

---

## Passo 4: Preparar o seu currículo (XML do Lattes, PDF ou DOCX)

Este tutorial usa o **XML do Lattes**, mas você também pode usar um currículo em **PDF** (`cv.pdf`) ou **Word** (`cv.docx`). Essa alternativa atende quem está fora da academia ou prefere partir de um currículo profissional tradicional. Salve o arquivo em `portfolio-demo`, confira se o nome está no `.gitignore` e cite `@cv.pdf` ou `@cv.docx` no prompt do Passo 5.

Veja a diferença entre os formatos no Antigravity:

| Critério | XML do Lattes | PDF ou DOCX (`cv.pdf` / `cv.docx`) |
| :--- | :--- | :--- |
| **Precisão dos dados** | **Máxima.** Os dados chegam estruturados em tags, como *Digital Object Identifiers* (DOIs), anos, instituições, *Open Researcher and Contributor ID* (ORCID) e softwares. | **Boa.** Atende bem currículos profissionais, mas layouts em colunas podem exigir revisão extra. |
| **Privacidade** | Contém dados privados (CPF, endereço, filiação). Exige `.gitignore` e revisão. | Depende do conteúdo do documento. Mantenha o arquivo no `.gitignore`. |

Para baixar o XML do Lattes:

1. Acesse `lattes.cnpq.br` e entre na área logada (**Atualizar currículo**).
2. Na barra lateral esquerda (**Menu secundário**), clique no ícone **Exportar**, selecione **XML** e clique em **Confirmar**.
3. Descompacte o `.zip` baixado, renomeie o arquivo para `curriculo.xml` e mova-o para `~/portfolio-demo`.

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

Antes de avançar, confirme no terminal que o Git ignora o arquivo do currículo:

```bash
git status --short
```

A saída precisa ficar **vazia**. Se `curriculo.xml` (ou `cv.pdf` / `cv.docx`) não aparecer na lista, o `.gitignore` está ativo.

---

## Passo 5: Abrir o projeto no Antigravity e gerar o portfólio

Na tela inicial do Google Antigravity, não há um botão clássico *Open Folder* na barra lateral. Para abrir sua pasta:

1. Na caixa de prompt na parte inferior, clique em **`Sem projeto ⌄`** → **`Novo projeto`** e selecione `portfolio-demo`.
2. *(Opcional)* No canto inferior direito da caixa de prompt, clique no ícone de escudo (**Permissões locais**). Troque de **Automático** para **Solicitar revisão** se quiser aprovar manualmente cada ação do agente.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/006.png" alt="Seleção de projeto na barra inferior do Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Menu <strong>Sem projeto</strong> na barra inferior do Antigravity para adicionar a pasta <code>portfolio-demo</code>.</figcaption>
</figure>

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/007.png" alt="Opções de permissões locais no Google Antigravity" width="1398" height="913" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Menu de permissões locais exibindo os modos <strong>Solicitar revisão</strong>, <strong>Automático</strong> e <strong>Turbo</strong>.</figcaption>
</figure>

Com o projeto selecionado, cole e envie o prompt abaixo *(se usar PDF ou Word, troque `@curriculo.xml` por `@cv.pdf` ou `@cv.docx`)*:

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

O agente lê o `AGENTS.md`, extrai os dados públicos do currículo, gera os três arquivos e executa validações de estrutura e privacidade.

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

Como o site não usa servidor nem etapa de build, abra o `index.html` diretamente no navegador. Você pode dar um duplo clique no gerenciador de arquivos ou rodar `xdg-open index.html` no terminal do Linux.

Confira três itens antes de publicar:

1. Ausência de dados sensíveis no texto, como CPF, endereço ou telefone pessoal;
2. Validade dos links externos (Lattes, ORCID, LinkedIn, GitHub e DOIs);
3. Funcionamento do botão de modo claro/escuro e do layout em tela estreita de celular.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/010.png" alt="Portfólio acadêmico aberto localmente no navegador" width="1894" height="898" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Portfólio acadêmico aberto diretamente no navegador via <code>file://</code> antes do envio ao GitHub.</figcaption>
</figure>

---

## Passo 7: Enviar o código para o GitHub

Mesmo que o agente consiga rodar comandos Git, **faça a conferência e o envio manualmente**. No terminal, verifique os arquivos prontos para envio:

```bash
git status --short
```

A lista deve exibir apenas `index.html`, `script.js` e `style.css`, sem o arquivo do currículo. Com o status limpo, execute o commit e o push:

```bash
git add index.html style.css script.js
git commit -m "feat: portfólio acadêmico em HTML puro criado com Antigravity"
git push -u origin HEAD
```

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/011.png" alt="Terminal exibindo git status, commit e push" width="1102" height="528" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Conferência com <code>git status --short</code> seguida de commit e push na branch de checkpoint.</figcaption>
</figure>

Em seguida, abra e mescle o Pull Request pelo terminal para levar os arquivos da branch de checkpoint até a branch principal `main`:

```bash
gh pr create --fill && gh pr merge --merge --delete-branch
```

Esse comando cria o Pull Request, aprova a mesclagem na `main` e apaga a branch temporária de checkpoint. Com o merge concluído, o repositório fica pronto para o deploy.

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

Em poucos segundos, o site entra no ar com HTTPS automático e um link público `.vercel.app`. Depois dessa configuração, qualquer atualização enviada para a branch `main` no GitHub atualiza o portfólio automaticamente.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/016.png" alt="Tela Deployed to Production na Vercel com o portfólio no ar" width="1249" height="834" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Confirmação <strong>Deployed to Production</strong> na Vercel com prévia do portfólio publicado em produção.</figcaption>
</figure>

---

## Modelos, permissões e consumo de cota no Antigravity

Antes de criar páginas maiores ou rodar dezenas de ajustes, conheça três configurações do Google Antigravity que equilibram qualidade, segurança e cota.

Em `Configurações → Modelos`, você separa o **Modelo orquestrador** do **Modelo executor**. O orquestrador planeja a tarefa, define o design e revisa o resultado. O executor, mais rápido e econômico, pesquisa, edita e valida arquivos. Em um portfólio estático simples, um executor ágil economiza cota sem reduzir a clareza do código.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/017.png" alt="Tela de configuração de modelos no Google Antigravity mostrando Modelo orquestrador e Modelo executor" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Painel <strong>Configurações → Modelos</strong> no Antigravity, onde se escolhe o modelo orquestrador, o modelo executor e chaves de API opcionais.</figcaption>
</figure>

As **permissões locais** oferecem três modos vistos no Passo 5: **Solicitar revisão**, **Automático** e **Turbo**. O modo **Solicitar revisão** exige aprovação explícita antes de ações sensíveis. O modo **Automático** permite que o agente execute comandos seguros dentro do sandbox. O modo **Turbo** executa comandos sem restrições e deve ficar restrito a ambientes descartáveis. Para iniciantes, **Solicitar revisão** ou **Automático** oferecem o melhor equilíbrio.

Em `Configurações → Uso`, você acompanha o **limite semanal restante** e o **limite de 5 horas restante**. O painel também controla a ativação do uso excedente de créditos. A geração completa deste portfólio consumiu uma pequena fração da janela de 5 horas.

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img src="/post/lattes-antigravity-vercel/018.png" alt="Painel Uso no Google Antigravity exibindo limite semanal restante e limite de 5 horas restante" width="1405" height="906" loading="lazy" decoding="async" style="margin: 0 auto;" />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">Painel <strong>Configurações → Uso</strong> mostrando o plano ativo, o limite semanal restante e o limite de 5 horas restante.</figcaption>
</figure>

---

## Cuidados essenciais ao usar *vibe coding*

Construir projetos em linguagem natural economiza horas, mas ainda exige critério técnico de quem assina o código. Cinco práticas reduzem os riscos mais comuns:

1. Proteja dados sensíveis com `.gitignore`. Liste `curriculo.xml`, PDFs com CPF ou endereço e arquivos `.env` antes de versionar em repositórios públicos, e confira sempre com `git status --short`.
2. Crie branches de checkpoint no Git antes de deixar o agente editar arquivos. Se algo sair do esperado, você volta ao estado limpo com um único comando.
3. Revise o `index.html` no navegador como editor humano. Confira títulos de artigos, instituições, datas, DOIs e links externos, pois agentes de IA podem resumir ou truncar informações importantes sem perceber.
4. Use um `AGENTS.md` curto para evitar complexidade desnecessária. Sem regras explícitas, os modelos tendem a instalar frameworks pesados e dezenas de dependências em tarefas simples.
5. Mantenha o `git commit` e o `git push` sob controle humano. Deixe o agente acelerar a escrita e os testes locais, mas faça a conferência final e o envio para o repositório remoto manualmente.

---

## Alternativa: publicar direto no GitHub Pages

Se você preferir manter tudo no GitHub sem criar conta na Vercel, o mesmo repositório funciona no **GitHub Pages**. Basta ativar o recurso em *Settings → Pages*.

O caminho completo está descrito no guia **[Como publicar um site estático no GitHub Pages](/post/ghpages/)**.

---

## Como atualizar o portfólio no futuro

Quando você publicar um novo artigo ou mudar de vínculo no Lattes, não precisa refazer o site do zero. Substitua o `curriculo.xml` (ou `cv.pdf`/`cv.docx`) na pasta local, abra o projeto no Antigravity e peça ao agente para atualizar apenas as seções novas. Depois dos testes locais, envie o `git commit` e o `git push` para a branch `main`. A nova versão entra no ar em segundos.

---

## Para saber mais e referências

Para se aprofundar no uso de agentes de IA na programação, em práticas de *vibe coding* e nas ferramentas usadas neste tutorial, consulte:

- **[Documentação oficial do Google Antigravity (em português)](https://antigravity.google/docs/getting-started/?hl=pt-br)** reúne primeiros passos, instalação no Linux, Windows e macOS, atalhos, comandos de barra e práticas de verificação (ciclos de checagem, arquivos de regras e checkpoints).
- **[Visão geral dos recursos do Google Antigravity](https://antigravity.google/docs/features/)** detalha as superfícies da ferramenta: App desktop, CLI, extensões de IDE (*Integrated Development Environment*) e navegador integrado, além das permissões e do sandbox.
- **[Padrão aberto `agents.md`](https://agents.md/)** traz a especificação e exemplos reais de arquivos `AGENTS.md` para orientar agentes de código em projetos de vários portes.
- **[Vibe engineering — Simon Willison](https://simonwillison.net/2025/Oct/7/vibe-engineering/)** mostra como combinar a velocidade do *vibe coding* com práticas de engenharia de software, como controle de versão no Git, planejamento prévio, revisão manual e ambientes de preview.
- **[Agentic Engineering Patterns — Simon Willison](https://simonwillison.net/guides/agentic-engineering-patterns/)** reúne padrões e antipadrões para trabalhar com agentes de código e explica por que manter código bom continua dependente de revisão e método, mesmo com a queda no custo de escrita.

---

> **Nota de transparência:** o autor conduziu a execução prática no Linux, os testes no GitHub e na Vercel e a revisão técnica final deste guia. Ferramentas de IA (Google Gemini e Google Antigravity) apoiaram a redação, a estruturação do texto e o fluxograma visual.
