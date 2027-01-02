---
title: 'Normalization (1NF to 3NF), CTEs, and Window Functions in PostgreSQL'
slug: sql-pratica-parte-3-normalizacao-ctes-window-functions-en
date: '2026-12-27'
lang: en
translationKey: sql-pratica-parte-3-normalizacao-ctes-window-functions
kind: technical-note
math: false
featured: false
summary: Hands-on PostgreSQL lab (DBeaver or psql) covering update anomalies in denormalized tables, normalization up to 3NF, WITH CTEs, and Window Functions (ROW_NUMBER, RANK, DENSE_RANK, and LAG).
tags:
- sql
- postgresql
- dbeaver
- normalization
- cte
- window-functions
- databases
---

In the [first SQL post](/post/crud/) *(in Portuguese)*, we covered database creation and basic row manipulation. In [Part 2 of this series](/post/sql-pratica-parte-2-joins-null-postgresql-en/), we practiced filters, `JOINs`, aggregations, and `NULL` traps in PostgreSQL.

This **Part 3** has two goals in PostgreSQL. First, it restructures tables to eliminate data inconsistencies. Second, it organizes analytical queries cleanly with **CTEs** (Common Table Expressions) and **Window Functions**.

Run the SQL blocks below in **DBeaver** or the `psql` command-line client to reproduce the entire lab.

## 1. The Problem: Denormalized Tables and Update Anomalies

Quick prototypes often pack every column into a single table. The script below creates `pedidos_baguncados` to demonstrate the resulting risks:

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

That `UPDATE` creates an **update anomaly**. Ana's city changes to `'Piracicaba - SP'` on the keyboard row, while the mouse row still stores `'Piracicaba'`. The `telefones` column also stores two phone numbers in a single text cell, which complicates searches and filters.

## 2. The Solution: Normalization up to Third Normal Form (3NF)

To fix those anomalies, we split `pedidos_baguncados` into 6 tables linked by foreign keys (`REFERENCES`), progressing through Third Normal Form (`3NF`):

1. In First Normal Form (`1NF`), each cell stores one atomic value. Phone numbers move out of the comma-separated text column into `cliente_telefones`.
2. In Second Normal Form (`2NF`), we remove attributes that depend on only part of the composite key `(id_pedido, id_produto)`. Product names and catalog prices move to `produtos`, and the customer link moves to `pedidos_norm`.
3. In Third Normal Form (`3NF`), we eliminate transitive dependencies. Because the city depends on the postal code (`cep`) rather than directly on the customer, addresses move to `ceps`.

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
    alt="ER diagram in DBeaver comparing the 6 normalized 3NF tables (itens_pedido, produtos, pedidos_norm, clientes_norm, cliente_telefones, and ceps) with the isolated table pedidos_baguncados."
    width="595"
    height="278"
    loading="lazy"
    decoding="async"
    style="margin: 0 auto;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    ER diagram in DBeaver: the 6 normalized 3NF tables connected by foreign keys on the left, and the original <code>pedidos_baguncados</code> table isolated on the right.
  </figcaption>
</figure>

Next, we populate the 6 normalized tables. Adding `ON CONFLICT ... DO NOTHING` lets you re-run the script safely:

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

## 3. Clean Queries with CTEs (`WITH`)

A **CTE** acts like a named temporary table that exists only for the duration of one query. This structure keeps SQL easier to read than nested subqueries.

### Example A: General Order Summary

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

### Example B: Filtering Before Aggregation

To inspect a single city, place `WHERE` before `GROUP BY`. That order reduces the working row set before aggregation runs:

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

## 4. Analysis Without Collapsing Rows: Window Functions (`OVER`)

`GROUP BY` collapses multiple rows into one summary row. **Window Functions** compute rankings, running totals, and neighbor comparisons while keeping every individual order visible.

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
    alt="DBeaver output of the resumo_pedidos CTE with ROW_NUMBER, RANK, DENSE_RANK partitioned by cidade, and LAG, showing all 7 orders with valor_total, pos_row, pos_rank, pos_dense, and valor_anterior."
    width="1124"
    height="726"
    loading="lazy"
    decoding="async"
    style="margin: 0;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    Query result in DBeaver: <code>ROW_NUMBER()</code>, <code>RANK()</code>, <code>DENSE_RANK()</code> partitioned by <code>cidade</code>, and <code>LAG()</code> returning <code>valor_anterior</code> (with <code>NULL</code> on the first row).
  </figcaption>
</figure>

| Function | Behavior |
| :--- | :--- |
| **`ROW_NUMBER()`** | Numbers rows sequentially (`1, 2, 3...`), even when values tie. |
| **`RANK()`** | Repeats positions on ties and skips the next number (for example, `1, 2, 2, 4`). |
| **`DENSE_RANK()` with `PARTITION BY`** | Restarts the ranking inside each `cidade` without skipping numbers on ties (for example, `1, 2, 2, 3`). |
| **`LAG()`** | Pulls `valor_total` from the previous order sorted by `id_pedido` so you can compare sequential orders. |

### Practical Next Step

As an exercise, update the final query to compute a `diferenca_anterior` column outside the CTE using `valor_total - valor_anterior`. You can also test `LEAD()` to compare each order with the next one.

> **Transparency note:** I designed and validated the normalization scenario, SQL queries, and PostgreSQL tests in DBeaver. AI tools supported section structure, clarity editing, and English translation, with my final technical review before publication.
