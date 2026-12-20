---
title: Quatro Formas de Usar LLMs Offline no Seu Computador
slug: waysllms
date: '2024-10-13'
lang: pt-BR
kind: technical-note
math: false
featured: false
summary: Quatro Abordagens para utilizar um LLM offline em seus computador
tags:
- GPT
- prompt
- VS Code
- engineering
- IA
- AI
- Offline
---

Outros posts sobre o tema:

[Como Criar um Pipeline em Python para Testar Modelos no Hugging Face](/post/hface/)

[Dicas de Engenharia de Prompt](/post/prompt1/)

[Parte 1 - Instalando o Ollama no Linux](/post/ollama/)

[Parte 2 - Instalando o Ollama no Windows](/post/ollamawin/)

[Parte 3 - Instalando o Ollama no Android pt.1](/post/llmandroid/)

[Parte 4 - Instalando o Ollama no Android pt.2](/post/llmtermux/)

[Parte 6 - RAG Offline: Usando LM Studio e Ollama para Processar Documentos](/post/rag/)


Neste vídeo, apresento quatro formas de integrar uma LLM offline ao seu fluxo de trabalho:


<figure class="editorial-video">
  <div class="editorial-video-frame">
    <iframe src="https://www.youtube-nocookie.com/embed/ES_FWZnWwRM" title="YouTube video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
  </div>
  <figcaption>Video · <a href="https://www.youtube.com/watch?v=ES_FWZnWwRM" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></figcaption>
</figure>


Lembre-se de que, por rodarem offline, essas aplicações dependem do poder computacional do seu computador, da quantidade de memória RAM e da capacidade de processamento da sua GPU.

Neste vídeo, utilizei um notebook Acer Nitro com CPU Core i5 9300H, 16 GB de RAM e GPU Nvidia GeForce GTX 1650.

![infohw](/post/waysllms/neofetch.png)

**Importante:** Nunca use LLMs como oráculos ou fontes de informação definitiva; já encontrei vários erros em modelos, tanto online quanto offline. Utilize-os apenas como suporte para suas atividades.

## 1. No Terminal:

Acesse e utilize um LLM diretamente pelo terminal com o [Ollama](https://ollama.com/), aproveitando sua flexibilidade e eficiência. Os links acima ensinam como instalá-lo no [Windows](/post/ollamawin/), [Linux](/post/ollama/), [Android via aplicativo](/post/llmandroid/) e [via Termux](/post/llmtermux/).

Alguns comandos úteis:

1. Para listar os modelos baixados na sua máquina:

```bash
ollama list
```

2. Para rodar/baixar um modelo:

```bash
ollama run <modelo>
```

![Autocomplete](/post/waysllms/09.png)

Para obter informações sobre a performance do modelo em sua máquina, adicione a flag *--verbose*:

```bash
ollama run <modelo> --verbose
```

![Autocomplete](/post/waysllms/10.png)

Para saber qual modelo LLM está rodando no server ollama em determinado momento e se ele está utilizando a CPU ou GPU de seu computador:

```bash
ollama ps
```

![Autocomplete](/post/waysllms/16.png)

Para remover um modelo específico:

```bash
ollama rm <modelo>
```

Para sair do prompt de um modelo, digite:

```bash
/bye
```
ou Control + D.

![Autocomplete](/post/waysllms/17.png)

## 2. Em uma Interface Gráfica (GUI):

Neste exemplo, utilizo a interface disponível em [OpenWebUI](https://openwebui.com/), que instalei via [Docker](https://docs.openwebui.com/getting-started/) para uma experiência mais intuitiva, permitindo fácil alteração e teste de parâmetros do modelo.

Após a instalação do OpenWebUI via [Docker](https://docs.openwebui.com/getting-started/):

![Autocomplete](/post/waysllms/11.png)

Acesse-o em seu navegador em http://localhost:3000/:

![Autocomplete](/post/waysllms/12.png)

Ele solicitará a criação de uma conta para controle de acesso de usuários.

A interface é intuitiva, similar à de outros LLMs online. Basta escolher o modelo e começar a utilizar:

![Autocomplete](/post/waysllms/13.png)

![Autocomplete](/post/waysllms/14.png)

Observe que há controles para modificar os parâmetros do modelo:

![Autocomplete](/post/waysllms/15.png)

## 3. Como Extensão de Navegador:

Utilize o LLM através da [extensão de navegador Chrome](https://chromewebstore.google.com/detail/ollama-ui/cmgdpmlhgjhoadnonobjeekmfcehffco). Confira a [Ollama UI](https://github.com/ollama-ui/ollama-ui) para fácil integração, permitindo escolher entre vários modelos LLM disponíveis no seu computador e salvar seus chats.Para ativá-la, basta clicar no ícone da extensão.

![Autocomplete](/post/waysllms/08.png)

Também testei a extensão [Page-Assist](https://chromewebstore.google.com/detail/page-assist-a-web-ui-for/jfgfiigpkhlkbnfnbobbkinehhfdhndo) cujo código fonte pode ser [encontrado aqui](https://github.com/n4ze3m/page-assist).

![Autocomplete](/post/waysllms/18.png)

Ele também possui mais opções de configurações, inclusive para parametros do Chat:

![Autocomplete](/post/waysllms/19.png)

![Autocomplete](/post/waysllms/20.png)

Também é possivel ativar a função "Copilot", onde ele abre uma janela lateral e uma opção no menu de contexto. Na figura abaixo solicitei para ele traduzir um excerto do texto

![Autocomplete](/post/waysllms/22.png)

Inclusive você pode utilizar recursos de visão com o modelo [MiniCPM-V](https://ollama.com/library/minicpm-v):

![Autocomplete](/post/waysllms/23.png)

Inclusive Reconhecimento Óptico de Caracteres (OCR) de algum screenshot (nos meus testes, funcionou melhor em inglês do que em português):

![Autocomplete](/post/waysllms/24.png)

O vídeo abaixo demostra esta função:


<figure class="editorial-video">
  <div class="editorial-video-frame">
    <iframe src="https://www.youtube-nocookie.com/embed/tvWBVY0fQ2Q" title="YouTube video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
  </div>
  <figcaption>Video · <a href="https://www.youtube.com/watch?v=tvWBVY0fQ2Q" target="_blank" rel="noopener noreferrer">Watch on YouTube</a></figcaption>
</figure>


Você pode procurar mais extensões na própria loja de extensões do seu navegador:

![Autocomplete](/post/waysllms/21.png)


## 4. Em Aplicativos como o VSCode:

Existem várias extensões disponíveis para [integrar LLMs a aplicativos como o VS Code, Obsidian, etc](https://github.com/ollama/ollama#extensions--plugins). Neste vídeo, utilizei o [CodeGPT](https://codegpt.co/) no [VS Code](https://marketplace.visualstudio.com/items?itemName=DanielSanMedium.dscodegpt&ssr=false#overview), que proporciona funcionalidades adicionais diretamente no ambiente de desenvolvimento, como auto-complete e um chat integrado com o seu código. Enfrentei algumas dificuldades para encontrar um modelo que funcionasse no meu computador; o único modelo que funcionou para auto-complete foi o Qwen2.5.

![Autocomplete](/post/waysllms/01.png)

Enquanto você escreve código, sugestões aparecem em cinza, e basta pressionar TAB para aceitá-las, como no exemplo de uma função para encontrar números de Fibonacci. No entanto, o processo foi lento na minha máquina:

![Autocomplete](/post/waysllms/02.png)

Você pode verificar o status dos modelos em execução com o comando:

```bash
ollama ps
```

![Autocomplete](/post/waysllms/03.png)

Para o chat integrado, escolha entre vários provedores e modelos, podendo baixar novos modelos conforme necessário. No meu setup, funcionaram o Llama3.2:3B e o Granite-code:3B.

![Autocomplete](/post/waysllms/04.png)

O modelo Granite se destacou, oferecendo comandos como /Fix (corrige seu código), /Explain (explica seu código), /Refactor (refatora seu código), /Document (documenta seu código) e /Unit Test (cria testes unitários para seu código).

![Autocomplete](/post/waysllms/05.png)

Aqui está um exemplo de criação de uma unidade de teste para o código:

![Autocomplete](/post/waysllms/06.png)

Agora, note que estamos usando o modelo Granite:

![Autocomplete](/post/waysllms/07.png)

Lembre-se de que todas essas quatro aplicações ainda são experimentais e devem ser validadas antes de qualquer uso em produção.

Sucesso a todos!
