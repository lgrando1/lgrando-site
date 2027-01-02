---
title: 'Practical SQL (Part 2): From Basic SELECT to JOINs and NULL Traps in PostgreSQL'
slug: sql-pratica-parte-2-joins-null-postgresql-en
date: '2026-12-24'
lang: en
translationKey: sql-pratica-parte-2-joins-null-postgresql
kind: technical-note
math: false
featured: false
summary: Hands-on SQL lab in PostgreSQL (via DBeaver) covering filters, NULL handling, CASE WHEN, aggregations, INNER JOIN, LEFT JOIN, anti-join, and the 3 most common mistakes.
tags:
- sql
- postgresql
- dbeaver
- joins
- databases
---

In [Part 1 on basic CRUD](/post/crud/) *(in Portuguese)*, we created databases, defined tables, and ran `INSERT`, `SELECT`, `UPDATE`, and `DELETE` (Create, Read, Update, and Delete) on a single **MySQL** table. In real projects, data lives across multiple related tables and frequently contains missing values (`NULL`).

This Part 2 moves the lab to **PostgreSQL**, executed through **DBeaver**. The script therefore uses PostgreSQL-specific features such as `ILIKE` and `IS DISTINCT FROM`. It serves as a quick reference for four topics:

- Filtering and sorting with `WHERE`, `IN`, `BETWEEN`, `ILIKE`, `DISTINCT`, and `ORDER BY`;
- Conditional logic inside queries using `CASE WHEN`;
- Table relationships with `INNER JOIN`, `LEFT JOIN`, and anti-join;
- Aggregation with `GROUP BY` and `COUNT(column)`. Add `HAVING` after `GROUP BY` to filter aggregated groups.

For curated books, courses, and verified references on SQL and databases, visit [Roadmaps & Curation](/roadmaps/).

---

## Lab Schema (`clientes` and `pedidos`)

To test commands without massive datasets, we use a compact online-store schema with a **1:N** relationship (one customer can place zero, one, or many orders):

| Table | Column | Type / Constraint | Role in the lab |
| :--- | :--- | :--- | :--- |
| `clientes` | `id_cliente` | `INT PRIMARY KEY` | Unique customer identifier (never `NULL`) |
| `clientes` | `nome` | `TEXT NOT NULL` | Required customer name |
| `clientes` | `cidade` | `TEXT` | Allows `NULL`. `Carla` has no city to test `IS NULL`, `<>`, and `DISTINCT` |
| `pedidos` | `id_pedido` | `INT PRIMARY KEY` | Unique order identifier |
| `pedidos` | `id_cliente` | `INT REFERENCES clientes(id_cliente)` | Foreign key linking each order to a customer (`Diego` has no orders) |
| `pedidos` | `valor` | `NUMERIC(10,2) NOT NULL` | Exact currency value. Avoids rounding errors from `FLOAT`/`DOUBLE` |
| `pedidos` | `status` | `TEXT NOT NULL` | Order state (`'pago'` or `'cancelado'`) |

---

## The 3 Most Common Daily SQL Traps

Before running the script, review the three silent mistakes that most often produce wrong SQL reports:

> **1. `WHERE cidade <> 'Piracicaba'` hides rows containing `NULL`**
> In SQL, comparing `NULL` with `=` or `<>` returns unknown, so `WHERE` discards the row. To keep customers with a missing city, add `OR c.cidade IS NULL` or use `c.cidade IS DISTINCT FROM 'Piracicaba'` in PostgreSQL.
>
> **2. Filtering the right-hand table in `WHERE` breaks `LEFT JOIN`**
> Writing `LEFT JOIN pedidos p ... WHERE p.status = 'pago'` drops customers whose `p.status` is `NULL`. That turns a `LEFT JOIN` into an `INNER JOIN`. Move `AND p.status = 'pago'` into the `ON` clause instead.
>
> **3. `COUNT(*)` vs. `COUNT(p.id_pedido)` after a `LEFT JOIN`**
> `COUNT(*)` counts every row in the result, including the `NULL`-padded row on the right side of a `LEFT JOIN`. That returns `1` by mistake for customers with no paid orders. `COUNT(p.id_pedido)` ignores `NULL` and returns `0`.

---

## 1. DDL: Creating Tables and Relationships

**DDL** (Data Definition Language) defines the database structure. Open a test database in PostgreSQL (or a dedicated schema in DBeaver) and run the table creation script first:

```sql
/*
- Laboratório Prático de SQL (PostgreSQL) — Do Básico aos JOINs
- Autor: Leonardo Grando (lgrando.com.br)
- Continuação de: https://lgrando.com.br/post/crud/
- Objetivo: Criar um banco enxuto de loja online e praticar DDL, DML,
-           filtros, tratamento de NULL, CASE WHEN, agregações e JOINs.
 */

-- ============================================================================
-- 1. DDL (Data Definition Language): Criação das tabelas e relacionamentos
-- ============================================================================

-- Tabela de clientes (lado "1" do relacionamento 1:N)
CREATE TABLE clientes (
    id_cliente INT PRIMARY KEY,       -- Chave primária: única e nunca NULL
    nome       TEXT NOT NULL,         -- Campo obrigatório
    cidade     TEXT                   -- Permite NULL (ex.: cadastro incompleto)
);

-- Tabela de pedidos (lado "N" do relacionamento 1:N)
CREATE TABLE pedidos (
    id_pedido  INT PRIMARY KEY,
    -- Chave estrangeira: garante integridade referencial com 'clientes'
    id_cliente INT REFERENCES clientes(id_cliente),
    -- NUMERIC(10,2) evita erros de arredondamento típicos de FLOAT/DOUBLE
    valor      NUMERIC(10,2) NOT NULL,
    status     TEXT NOT NULL
);
```

---

## 2. DML: Initial Load with Edge Cases

In the **DML** (Data Manipulation Language) step, we insert the test rows. Two edge cases are intentional: **Carla** (`id_cliente = 3`) has `cidade = NULL`, and **Diego** (`id_cliente = 4`) has no rows in `pedidos`.

```sql
-- ============================================================================
-- 2. DML (Data Manipulation Language): Carga inicial de dados de teste
-- ============================================================================

-- Casos de borda inseridos de propósito para os exercícios:
-- • Carla está com cidade = NULL (testa IS NULL, <> e COUNT)
-- • Diego não possui nenhum pedido (testa LEFT JOIN e anti-join)
INSERT INTO clientes (id_cliente, nome, cidade) VALUES
    (1, 'Ana',   'Piracicaba'),
    (2, 'Bruno', 'Campinas'),
    (3, 'Carla', NULL),
    (4, 'Diego', 'Piracicaba');

INSERT INTO pedidos (id_pedido, id_cliente, valor, status) VALUES
    (101, 1, 150.00, 'pago'),
    (102, 1, 300.00, 'pago'),
    (103, 2, 200.00, 'cancelado'),
    (104, 3, 500.00, 'pago');
```

---

## 3. DQL: Filters, `NULL`, Sorting, `DISTINCT`, and `CASE WHEN`

Queries `[1]` through `[9]` belong to **DQL** (Data Query Language). They practice everyday reads on a single table, safe `NULL` comparisons, and conditional labeling.

*Queries without `ORDER BY` do not guarantee a fixed row order in PostgreSQL. The tables below show the exact output produced by the initial lab data.*

### Basic Filters, `IS NULL`, and Sorting (`[1]`–`[3]`)

```sql
-- ============================================================================
-- 3. DQL (Filtros, NULL, Ordenação, DISTINCT e CASE WHEN)
-- ============================================================================

-- [1] Filtrando valores ausentes (NULL)
-- Atenção: "= NULL" não funciona em SQL; o correto é sempre "IS NULL".
SELECT c.nome, c.cidade
FROM clientes c
WHERE c.cidade IS NULL;


-- [2] Filtro simples + Ordenação decrescente (DESC)
-- Comparações com texto usam "=", nunca "IS".
SELECT *
FROM pedidos p
WHERE p.status = 'pago'
ORDER BY p.valor DESC;


-- [3] Filtros combinados (AND) + Ordenação crescente (ASC)
-- Traz apenas pedidos pagos acima de 200, do menor para o maior valor.
SELECT p.id_pedido, p.valor
FROM pedidos p
WHERE p.status = 'pago'
  AND p.valor > 200.00
ORDER BY p.valor ASC;
```

**[1] `WHERE c.cidade IS NULL` (1 row)**

| nome | cidade |
| :--- | :--- |
| Carla | `NULL` |

**[2] `status = 'pago' ORDER BY valor DESC` (3 rows)**

| id_pedido | id_cliente | valor | status |
| :--- | :--- | :--- | :--- |
| 104 | 3 | 500.00 | pago |
| 102 | 1 | 300.00 | pago |
| 101 | 1 | 150.00 | pago |

**[3] `status = 'pago' AND valor > 200.00 ORDER BY valor ASC` (2 rows)**

| id_pedido | valor |
| :--- | :--- |
| 102 | 300.00 |
| 104 | 500.00 |

### Lists (`IN`), Pattern Search (`ILIKE`), and Ranges (`BETWEEN`) (`[4]`–`[6]`)

```sql
-- [4] Lista de valores permitidos (IN)
-- Substitui múltiplos "OR" na mesma coluna de forma mais legível.
SELECT *
FROM clientes c
WHERE c.cidade IN ('Campinas', 'Piracicaba');


-- [5] Busca por padrão ignorando maiúsculas/minúsculas (ILIKE)
-- Recurso do PostgreSQL: 'a%' encontra nomes que começam com "A" ou "a".
SELECT c.nome, c.cidade
FROM clientes c
WHERE c.nome ILIKE 'a%';


-- [6] Intervalo inclusivo (BETWEEN)
-- Inclui tanto o limite inferior (150) quanto o superior (350).
SELECT p.id_pedido, p.valor
FROM pedidos p
WHERE p.valor BETWEEN 150.00 AND 350.00;
```

**[4] `WHERE c.cidade IN ('Campinas', 'Piracicaba')` (3 rows)**

| id_cliente | nome | cidade |
| :--- | :--- | :--- |
| 1 | Ana | Piracicaba |
| 2 | Bruno | Campinas |
| 4 | Diego | Piracicaba |

**[5] `WHERE c.nome ILIKE 'a%'` (1 row)**

| nome | cidade |
| :--- | :--- |
| Ana | Piracicaba |

**[6] `WHERE p.valor BETWEEN 150.00 AND 350.00` (3 rows)**

| id_pedido | valor |
| :--- | :--- |
| 101 | 150.00 |
| 102 | 300.00 |
| 103 | 200.00 |

### The `<>` Trap with `NULL`, `DISTINCT`, and `CASE WHEN` (`[7]`–`[9]`)

```sql
-- [7] Pegadinha clássica do NULL com operador de diferença (<>)
-- Apenas "cidade <> 'Piracicaba'" descarta silenciosamente linhas com NULL.
-- Por isso é necessário incluir "OR c.cidade IS NULL".
-- (Alternativa PostgreSQL: WHERE c.cidade IS DISTINCT FROM 'Piracicaba')
SELECT *
FROM clientes c
WHERE c.cidade <> 'Piracicaba'
   OR c.cidade IS NULL;


-- [8] Valores únicos (DISTINCT)
-- Remove cidades duplicadas no resultado (mantém apenas uma ocorrência de NULL).
SELECT DISTINCT c.cidade
FROM clientes c;


-- [9] Lógica condicional dentro da consulta (CASE WHEN)
-- Cria uma coluna calculada ('faixa') classificando cada pedido pelo valor.
-- As condições são avaliadas de cima para baixo; a primeira verdadeira vence.
SELECT
    p.id_pedido,
    p.valor,
    CASE
        WHEN p.valor >= 400.00 THEN 'alto'
        WHEN p.valor >= 200.00 THEN 'medio'
        ELSE 'baixo'
    END AS faixa
FROM pedidos p;
```

**[7] `WHERE c.cidade <> 'Piracicaba' OR c.cidade IS NULL` (2 rows)**

| id_cliente | nome | cidade |
| :--- | :--- | :--- |
| 2 | Bruno | Campinas |
| 3 | Carla | `NULL` |

*Without `OR c.cidade IS NULL`, only `Bruno` appears.*

**[8] `SELECT DISTINCT c.cidade` (3 rows)**

| cidade |
| :--- |
| Campinas |
| Piracicaba |
| `NULL` |

**[9] `CASE WHEN`: computed column `faixa` (4 rows)**

| id_pedido | valor | faixa |
| :--- | :--- | :--- |
| 101 | 150.00 | baixo |
| 102 | 300.00 | medio |
| 103 | 200.00 | medio |
| 104 | 500.00 | alto |

---

## 4. JOINs and Aggregation (Including Common Traps)

Now we join `clientes` and `pedidos`. Watch how **Diego** (no orders) and **Bruno** (one `'cancelado'` order) behave in each query.

### `INNER JOIN`, `LEFT JOIN`, and Anti-Join (`[10]`–`[12]`)

```sql
-- ============================================================================
-- 4. JOINs e Agregação (com as pegadinhas mais comuns)
-- ============================================================================

-- [10] INNER JOIN
-- Retorna apenas clientes que possuem correspondência na tabela de pedidos.
-- (Diego fica de fora por não ter nenhum pedido.)
SELECT
    c.nome,
    p.id_pedido,
    p.valor
FROM clientes c
INNER JOIN pedidos p
    ON c.id_cliente = p.id_cliente;


-- [11] LEFT JOIN
-- Mantém TODOS os clientes da tabela da esquerda ('clientes').
-- Quem não tem pedido (Diego) aparece com NULL nas colunas de 'pedidos'.
SELECT
    c.nome,
    p.id_pedido,
    p.valor
FROM clientes c
LEFT JOIN pedidos p
    ON c.id_cliente = p.id_cliente;


-- [12] Anti-join (LEFT JOIN + WHERE ... IS NULL)
-- Encontra quem NÃO tem correspondência na tabela da direita (apenas Diego).
-- Atenção: o "p.id_pedido IS NULL" precisa ir no WHERE, nunca no ON.
SELECT
    c.nome,
    p.id_pedido,
    p.valor
FROM clientes c
LEFT JOIN pedidos p
    ON c.id_cliente = p.id_cliente
WHERE p.id_pedido IS NULL;
```

**[10] `INNER JOIN` (4 rows; Diego is excluded)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Ana | 101 | 150.00 |
| Ana | 102 | 300.00 |
| Bruno | 103 | 200.00 |
| Carla | 104 | 500.00 |

**[11] `LEFT JOIN` (5 rows; Diego appears with `NULL`)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Ana | 101 | 150.00 |
| Ana | 102 | 300.00 |
| Bruno | 103 | 200.00 |
| Carla | 104 | 500.00 |
| Diego | `NULL` | `NULL` |

**[12] Anti-join (`LEFT JOIN` + `WHERE p.id_pedido IS NULL`) (1 row)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Diego | `NULL` | `NULL` |

### `LEFT JOIN` + Filter in `ON` + `COUNT(column)` (`[13]`)

Query `[13]` combines traps 2 and 3 in one scenario. The goal is to list **all 4 customers** with their paid order count (`Ana = 2`, `Bruno = 0`, `Carla = 1`, `Diego = 0`).

```sql
-- [13] A pegadinha clássica: LEFT JOIN + filtro no ON + COUNT(coluna)
-- • "AND p.status = 'pago'" vai no ON (e não no WHERE) para não excluir
--   clientes sem pedidos pagos (Bruno e Diego) do resultado.
-- • "COUNT(p.id_pedido)" ignora NULLs e retorna 0 corretamente.
--   (Usar COUNT(*) aqui retornaria 1 por engano para Bruno e Diego.)
-- • No PostgreSQL, agrupar apenas pela PK (c.id_cliente) já funciona por
--   dependência funcional, mas em SQL padrão costuma-se incluir c.nome.
SELECT
    c.nome,
    COUNT(p.id_pedido) AS qtd_pagos
FROM clientes c
LEFT JOIN pedidos p
    ON c.id_cliente = p.id_cliente
   AND p.status = 'pago'
GROUP BY c.id_cliente, c.nome
ORDER BY c.id_cliente;
```

<figure class="my-6 border border-linha bg-papel-ficha p-2">
  <img
    src="/images/dbeaver-postgresql-left-join-count-coluna.webp"
    alt="SQL query [13] in DBeaver using LEFT JOIN, filter in ON, and COUNT(p.id_pedido) in PostgreSQL, displaying Ana (2), Bruno (0), Carla (1), and Diego (0)."
    width="1920"
    height="1037"
    loading="lazy"
    decoding="async"
    style="margin: 0;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    Execution of query [13] in DBeaver: the <code>p.status = 'pago'</code> filter stays inside <code>ON</code>, and <code>COUNT(p.id_pedido)</code> keeps Bruno and Diego at 0.
  </figcaption>
</figure>

**[13] `LEFT JOIN` + filter in `ON` + `COUNT(p.id_pedido)` (4 rows)**

| nome | qtd_pagos |
| :--- | :--- |
| Ana | 2 |
| Bruno | 0 |
| Carla | 1 |
| Diego | 0 |

**Comparison: `COUNT(p.id_pedido)` vs. `COUNT(*)` (illustrative extra column)**

| nome | `COUNT(p.id_pedido)` (correct) | `COUNT(*)` (trap) |
| :--- | :--- | :--- |
| Ana | 2 | 2 |
| Bruno | 0 | 1 |
| Carla | 1 | 1 |
| Diego | 0 | 1 |

---

## Next Step: Part 3

Once you master `SELECT`, `NULL`, `CASE WHEN`, `GROUP BY`, and `JOINs`, the next step in PostgreSQL is writing readable analytical queries without nested subqueries. **Part 3** builds on the same schema with two features:

- Common Table Expressions (**CTEs**, using `WITH`) to break long queries into clear stages;
- **Window Functions** (`ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, and `LEAD`) to rank orders and compare consecutive purchases without hiding individual rows.

To review the fundamentals, visit [Basic Commands in MySQL (CRUD)](/post/crud/) *(in Portuguese)*. For additional SQL and data science resources, visit [Roadmaps & Curation](/roadmaps/).

> **Transparency note:** I designed and validated the SQL scenario, edge cases, and PostgreSQL tests in DBeaver. AI tools supported section structure, clarity editing, and English translation, with my final technical review before publication.
