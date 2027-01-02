---
title: 'Normalização (1FN a 3FN), CTEs e Window Functions no PostgreSQL'
slug: sql-pratica-parte-3-normalizacao-ctes-window-functions
date: '2026-12-27'
lang: pt-BR
translationKey: sql-pratica-parte-3-normalizacao-ctes-window-functions
kind: technical-note
math: false
featured: false
summary: Laboratório prático no PostgreSQL (DBeaver ou psql) cobrindo anomalias em tabelas desnormalizadas, normalização até a 3FN, CTEs com WITH e Window Functions (ROW_NUMBER, RANK, DENSE_RANK e LAG).
tags:
- sql
- postgresql
- dbeaver
- normalizacao
- cte
- window-functions
- banco-de-dados
---

No [primeiro post sobre SQL](/post/crud/), cobrimos a criação e a manipulação básica de dados. Na [Parte 2 da série](/post/sql-pratica-parte-2-joins-null-postgresql/), trabalhamos filtros, `JOINs`, agregações e pegadinhas de `NULL` no PostgreSQL.

Esta **Parte 3** cumpre dois objetivos no PostgreSQL. Primeiro, organiza as tabelas para evitar inconsistências nos dados. Depois, estrutura consultas analíticas limpas com **CTEs** (*Common Table Expressions*) e **Window Functions**.

Os blocos SQL abaixo permitem reproduzir todo o laboratório no **DBeaver** ou no cliente de terminal `psql`.

## 1. O problema: a tabela desnormalizada e as anomalias

Em projetos rápidos, é comum concentrar todos os campos em uma única tabela. O script abaixo cria `pedidos_baguncados` para ilustrar esse problema:

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

-- 1. Tabela Desnormalizada (para testes de anomalia)
CREATE TABLE pedidos_baguncados (
    id_pedido      INT,
    id_produto     INT,
    cliente_nome   TEXT,
    cliente_cep    TEXT,
    cliente_cidade TEXT,
    telefones      TEXT,
    nome_produto   TEXT,
    preco_catalogo NUMERIC(10,2),
    qtd            INT,
    PRIMARY KEY (id_pedido, id_produto)
);

INSERT INTO pedidos_baguncados VALUES
    (101, 1, 'Ana',   '13400-000', 'Piracicaba', '19-9999-1111, 19-8888-2222', 'Teclado', 100.00, 1),
    (101, 2, 'Ana',   '13400-000', 'Piracicaba', '19-9999-1111, 19-8888-2222', 'Mouse',    50.00, 2),
    (102, 1, 'Bruno', '13010-000', 'Campinas',   '19-7777-3333',               'Teclado', 100.00, 1);

-- Simulando uma anomalia de atualização
UPDATE pedidos_baguncados
SET cliente_cidade = 'Piracicaba - SP'
WHERE id_pedido = 101 AND id_produto = 1;
```

Esse `UPDATE` produz uma **anomalia de atualização**. A cidade de Ana muda para `'Piracicaba - SP'` na linha do teclado, mas continua `'Piracicaba'` na linha do mouse. Além disso, a coluna `telefones` guarda dois números na mesma célula de texto. Essa mistura dificulta buscas e filtros.

## 2. A solução: normalização até a 3ª Forma Normal (3FN)

Para corrigir essas anomalias, dividimos `pedidos_baguncados` em 6 tabelas ligadas por chaves estrangeiras (`REFERENCES`), avançando até a Terceira Forma Normal (`3FN`):

1. Na Primeira Forma Normal (`1FN`), cada célula guarda apenas um valor atômico. Os telefones saem da coluna de texto com vírgulas e vão para `cliente_telefones`.
2. Na Segunda Forma Normal (`2FN`), retiramos atributos que dependem só de parte da chave composta `(id_pedido, id_produto)`. Assim, `nome_produto` e `preco_catalogo` vão para `produtos`, e o vínculo com o cliente vai para `pedidos_norm`.
3. Na Terceira Forma Normal (`3FN`), removemos dependências transitivas. Como a cidade depende do CEP, e não diretamente do cliente, os endereços vão para a tabela `ceps`.

```sql
-- 2. DDL: Criação das Tabelas Normalizadas (3FN)
CREATE TABLE ceps (
    cep    TEXT PRIMARY KEY,
    cidade TEXT NOT NULL
);

CREATE TABLE clientes_norm (
    id_cliente INT PRIMARY KEY,
    nome       TEXT NOT NULL,
    cep        TEXT REFERENCES ceps(cep)
);

CREATE TABLE cliente_telefones (
    id_cliente INT REFERENCES clientes_norm(id_cliente),
    telefone   TEXT NOT NULL,
    PRIMARY KEY (id_cliente, telefone)
);

CREATE TABLE produtos (
    id_produto     INT PRIMARY KEY,
    nome_produto   TEXT NOT NULL,
    preco_catalogo NUMERIC(10,2) NOT NULL
);

CREATE TABLE pedidos_norm (
    id_pedido  INT PRIMARY KEY,
    id_cliente INT REFERENCES clientes_norm(id_cliente)
);

CREATE TABLE itens_pedido (
    id_pedido  INT REFERENCES pedidos_norm(id_pedido),
    id_produto INT REFERENCES produtos(id_produto),
    qtd        INT NOT NULL,
    PRIMARY KEY (id_pedido, id_produto)
);
```

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img
    src="/images/dbeaver-postgresql-normalizacao-3fn-er.webp"
    alt="Diagrama ER no DBeaver comparando as 6 tabelas normalizadas em 3FN (itens_pedido, produtos, pedidos_norm, clientes_norm, cliente_telefones e ceps) com a tabela isolada pedidos_baguncados."
    width="595"
    height="278"
    loading="lazy"
    decoding="async"
    style="margin: 0 auto;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    Diagrama ER no DBeaver: as 6 tabelas normalizadas em 3FN conectadas por chaves estrangeiras à esquerda e a tabela original <code>pedidos_baguncados</code> isolada à direita.
  </figcaption>
</figure>

Em seguida, inserimos os dados nas 6 tabelas normalizadas. A cláusula `ON CONFLICT ... DO NOTHING` permite reexecutar o script com segurança:

```sql
-- 3. DML: Povoamento das Tabelas Normalizadas
INSERT INTO ceps (cep, cidade) VALUES
    ('13400-000', 'Piracicaba'),
    ('13010-000', 'Campinas'),
    ('01001-000', 'São Paulo')
ON CONFLICT (cep) DO NOTHING;

INSERT INTO clientes_norm (id_cliente, nome, cep) VALUES
    (1, 'Ana',     '13400-000'),
    (2, 'Bruno',   '13010-000'),
    (3, 'Carla',   '13400-000'),
    (4, 'Diego',   '13010-000'),
    (5, 'Eduardo', '01001-000')
ON CONFLICT (id_cliente) DO NOTHING;

INSERT INTO produtos (id_produto, nome_produto, preco_catalogo) VALUES
    (1, 'Teclado', 100.00),
    (2, 'Mouse',    50.00),
    (3, 'Monitor', 800.00),
    (4, 'Headset', 200.00)
ON CONFLICT (id_produto) DO NOTHING;

INSERT INTO pedidos_norm (id_pedido, id_cliente) VALUES
    (101, 1),
    (102, 2),
    (103, 1),
    (104, 3),
    (105, 4),
    (106, 5),
    (107, 3)
ON CONFLICT (id_pedido) DO NOTHING;

INSERT INTO itens_pedido (id_pedido, id_produto, qtd) VALUES
    (101, 1, 1),
    (101, 2, 2),
    (102, 1, 1),
    (103, 4, 1),
    (104, 3, 1),
    (105, 4, 1),
    (106, 1, 3),
    (107, 2, 2)
ON CONFLICT (id_pedido, id_produto) DO NOTHING;

INSERT INTO cliente_telefones (id_cliente, telefone) VALUES
    (1, '19-9999-1111'),
    (1, '19-8888-2222'),
    (2, '19-7777-3333'),
    (3, '19-6666-4444'),
    (4, '19-5555-5555'),
    (5, '11-9444-6666')
ON CONFLICT (id_cliente, telefone) DO NOTHING;
```

## 3. Consultas organizadas com CTEs (`WITH`)

Uma **CTE** age como uma tabela temporária nomeada que existe apenas durante a consulta. Essa estrutura deixa o SQL mais legível do que subconsultas aninhadas.

### Exemplo A: resumo geral de pedidos

```sql
WITH resumo_pedidos AS (
    SELECT 
        p.id_pedido, 
        c.nome, 
        cp.cidade, 
        SUM(i.qtd * pr.preco_catalogo) AS valor_total
    FROM pedidos_norm p
    JOIN clientes_norm c ON p.id_cliente = c.id_cliente
    JOIN ceps cp ON c.cep = cp.cep
    JOIN itens_pedido i ON p.id_pedido = i.id_pedido
    JOIN produtos pr ON i.id_produto = pr.id_produto
    GROUP BY p.id_pedido, c.nome, cp.cidade
)
SELECT * 
FROM resumo_pedidos 
ORDER BY id_pedido;
```

### Exemplo B: filtro antes da agregação

Para consultar apenas uma cidade específica, posicione o `WHERE` antes do `GROUP BY`. Essa ordem reduz os dados logo na origem:

```sql
WITH pedidos_campinas AS (
    SELECT 
        p.id_pedido, 
        c.nome, 
        cp.cidade, 
        SUM(i.qtd * pr.preco_catalogo) AS valor_total
    FROM pedidos_norm p
    JOIN clientes_norm c ON p.id_cliente = c.id_cliente
    JOIN ceps cp ON c.cep = cp.cep
    JOIN itens_pedido i ON p.id_pedido = i.id_pedido
    JOIN produtos pr ON i.id_produto = pr.id_produto
    WHERE cp.cidade = 'Campinas' 
    GROUP BY p.id_pedido, c.nome, cp.cidade
)
SELECT *
FROM pedidos_campinas
ORDER BY id_pedido;
```

## 4. Análise sem perder as linhas: Window Functions (`OVER`)

O `GROUP BY` reduz várias linhas em um único resumo. Já as **Window Functions** calculam rankings, totais móveis e comparações com linhas vizinhas sem ocultar cada pedido individual.

```sql
WITH resumo_pedidos AS (
    SELECT 
        p.id_pedido, 
        c.nome, 
        cp.cidade, 
        SUM(i.qtd * pr.preco_catalogo) AS valor_total,
        ROW_NUMBER() OVER (ORDER BY SUM(i.qtd * pr.preco_catalogo) DESC) AS pos_row,
        RANK()       OVER (ORDER BY SUM(i.qtd * pr.preco_catalogo) DESC) AS pos_rank,
        DENSE_RANK() OVER (PARTITION BY cp.cidade ORDER BY SUM(i.qtd * pr.preco_catalogo) DESC) AS pos_dense,
        LAG(SUM(i.qtd * pr.preco_catalogo)) OVER (ORDER BY p.id_pedido) AS valor_anterior
    FROM pedidos_norm p
    JOIN clientes_norm c ON p.id_cliente = c.id_cliente
    JOIN ceps cp ON c.cep = cp.cep
    JOIN itens_pedido i ON p.id_pedido = i.id_pedido
    JOIN produtos pr ON i.id_produto = pr.id_produto
    GROUP BY p.id_pedido, c.nome, cp.cidade
)
SELECT * 
FROM resumo_pedidos 
ORDER BY id_pedido;
```

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img
    src="/images/dbeaver-postgresql-cte-window-functions-lag.webp"
    alt="Execução no DBeaver da CTE resumo_pedidos com ROW_NUMBER, RANK, DENSE_RANK por cidade e LAG, exibindo os 7 pedidos com valor_total, pos_row, pos_rank, pos_dense e valor_anterior."
    width="1124"
    height="726"
    loading="lazy"
    decoding="async"
    style="margin: 0;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    Resultado da consulta no DBeaver: <code>ROW_NUMBER()</code>, <code>RANK()</code>, <code>DENSE_RANK()</code> particionado por <code>cidade</code> e <code>LAG()</code> trazendo <code>valor_anterior</code> (com <code>NULL</code> na primeira linha).
  </figcaption>
</figure>

| Função | Comportamento |
| :--- | :--- |
| **`ROW_NUMBER()`** | Numera em sequência (`1, 2, 3...`), mesmo quando há empate de valor. |
| **`RANK()`** | Em empates, repete a posição e pula a seguinte (ex.: `1, 2, 2, 4`). |
| **`DENSE_RANK()` com `PARTITION BY`** | Reinicia o ranking em cada `cidade` e não pula números em empates (ex.: `1, 2, 2, 3`). |
| **`LAG()`** | Traz o `valor_total` do pedido anterior na ordem de `id_pedido` e permite comparar a evolução entre pedidos. |

### Próximo passo prático

Como exercício, ajuste a última consulta para calcular uma coluna `diferenca_anterior` fora da CTE com `valor_total - valor_anterior`. Você também pode testar `LEAD()` para comparar cada pedido com o seguinte.

> **Nota de transparência:** o autor desenvolveu e validou o cenário de normalização, as consultas SQL e os testes no PostgreSQL via DBeaver. Ferramentas de inteligência artificial (IA) generativa apoiaram a organização das seções, a revisão de clareza do texto e a preparação técnica para publicação, com conferência final do autor.
