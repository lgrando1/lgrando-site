---
title: 'SQL na Prática (Parte 2): Do SELECT Básico aos JOINs e Pegadinhas de NULL no PostgreSQL'
slug: sql-pratica-parte-2-joins-null-postgresql
date: '2026-12-24'
lang: pt-BR
kind: technical-note
math: false
featured: false
summary: Laboratório prático de SQL no PostgreSQL (via DBeaver) cobrindo filtros, tratamento de NULL, CASE WHEN, agregações, INNER JOIN, LEFT JOIN, anti-join e as 3 pegadinhas mais comuns.
tags:
- sql
- postgresql
- dbeaver
- joins
- banco-de-dados
---

Na [Parte 1 sobre CRUD básico](/post/crud/), vimos como criar bancos, definir tabelas e executar `INSERT`, `SELECT`, `UPDATE` e `DELETE` em uma tabela usando **MySQL**. No trabalho real, os dados ficam em várias tabelas relacionadas e costumam ter valores ausentes (`NULL`).

Esta Parte 2 muda para o **PostgreSQL** (testado via **DBeaver**), por isso recursos próprios dele como `ILIKE` e `IS DISTINCT FROM` aparecem no script. O laboratório funciona como continuação direta da Parte 1 e como guia de consulta rápida. O script cobre:

- Filtros e ordenação com `WHERE`, `IN`, `BETWEEN`, `ILIKE`, `DISTINCT` e `ORDER BY`;
- Lógica condicional na consulta com `CASE WHEN`;
- Relacionamentos com `INNER JOIN`, `LEFT JOIN` e anti-join;
- Agregação com `GROUP BY` e `COUNT(coluna)` (neste script focamos em `GROUP BY`; quando precisar filtrar grupos já agregados, use `HAVING` após o `GROUP BY`).

Para explorar livros, cursos e referências verificadas sobre SQL e bancos de dados, acesse também [Roadmaps e Curadoria](/roadmaps/).

---

## Esquema do laboratório (`clientes` e `pedidos`)

Para testar os comandos sem depender de bases gigantes, usamos um modelo enxuto de loja online com relacionamento **1:N** (um cliente pode ter zero, um ou vários pedidos):

| Tabela | Coluna | Tipo / Restrição | Papel no laboratório |
| :--- | :--- | :--- | :--- |
| `clientes` | `id_cliente` | `INT PRIMARY KEY` | Identificador único do cliente (nunca `NULL`) |
| `clientes` | `nome` | `TEXT NOT NULL` | Nome obrigatório do cliente |
| `clientes` | `cidade` | `TEXT` | Permite `NULL` — `Carla` entra sem cidade para testar `IS NULL`, `<>` e `DISTINCT` |
| `pedidos` | `id_pedido` | `INT PRIMARY KEY` | Identificador único do pedido |
| `pedidos` | `id_cliente` | `INT REFERENCES clientes(id_cliente)` | Chave estrangeira ligando pedido ao cliente (`Diego` não tem pedidos) |
| `pedidos` | `valor` | `NUMERIC(10,2) NOT NULL` | Valor exato em moeda, evitando erros de arredondamento de `FLOAT`/`DOUBLE` |
| `pedidos` | `status` | `TEXT NOT NULL` | Estado do pedido (`'pago'` ou `'cancelado'`) |

---

## As 3 pegadinhas mais comuns no dia a dia

Antes de rodar o script, vale fixar os três erros silenciosos que mais geram relatórios errados em SQL:

> **1. `WHERE cidade <> 'Piracicaba'` esconde quem tem `NULL`**
> Em SQL, comparar `NULL` com `=` ou `<>` gera resultado desconhecido, e o `WHERE` descarta a linha. Para incluir cadastros sem cidade, adicione `OR c.cidade IS NULL` ou use `c.cidade IS DISTINCT FROM 'Piracicaba'` no PostgreSQL.
>
> **2. Filtrar a tabela da direita no `WHERE` quebra o `LEFT JOIN`**
> Se você escreve `LEFT JOIN pedidos p ... WHERE p.status = 'pago'`, o `WHERE` descarta quem veio com `p.status` igual a `NULL`. O `LEFT JOIN` vira um `INNER JOIN`. Coloque `AND p.status = 'pago'` dentro do `ON`.
>
> **3. `COUNT(*)` vs. `COUNT(p.id_pedido)` após `LEFT JOIN`**
> `COUNT(*)` conta linhas inteiras, incluindo a linha com `NULL` à direita do `LEFT JOIN` (retornando `1` por engano para quem não tem pedido pago). Já `COUNT(p.id_pedido)` ignora `NULL` e devolve `0`.

---

## 1. DDL: criação das tabelas e relacionamentos

Crie um banco de testes no PostgreSQL (ou um schema dedicado no DBeaver) e execute primeiro a definição das duas tabelas:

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

## 2. DML: carga inicial com casos de borda

Os dados de teste incluem de propósito dois casos críticos: **Carla** (`id_cliente = 3`) com `cidade = NULL` e **Diego** (`id_cliente = 4`) sem nenhum pedido em `pedidos`.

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

## 3. DQL: filtros, `NULL`, ordenação, `DISTINCT` e `CASE WHEN`

As consultas `[1]` a `[9]` cobrem a leitura diária em uma única tabela, com foco em comparações seguras com `NULL` e classificação condicional.

*Consultas sem `ORDER BY` não garantem ordem fixa das linhas no PostgreSQL; os resultados abaixo refletem os valores da carga inicial do laboratório.*

### Filtros básicos, `IS NULL` e ordenação (`[1]`–`[3]`)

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

**[1] `WHERE c.cidade IS NULL` (1 linha)**

| nome | cidade |
| :--- | :--- |
| Carla | `NULL` |

**[2] `status = 'pago' ORDER BY valor DESC` (3 linhas)**

| id_pedido | id_cliente | valor | status |
| :--- | :--- | :--- | :--- |
| 104 | 3 | 500.00 | pago |
| 102 | 1 | 300.00 | pago |
| 101 | 1 | 150.00 | pago |

**[3] `status = 'pago' AND valor > 200.00 ORDER BY valor ASC` (2 linhas)**

| id_pedido | valor |
| :--- | :--- |
| 102 | 300.00 |
| 104 | 500.00 |

### Listas (`IN`), busca textual (`ILIKE`) e intervalos (`BETWEEN`) (`[4]`–`[6]`)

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

**[4] `WHERE c.cidade IN ('Campinas', 'Piracicaba')` (3 linhas)**

| id_cliente | nome | cidade |
| :--- | :--- | :--- |
| 1 | Ana | Piracicaba |
| 2 | Bruno | Campinas |
| 4 | Diego | Piracicaba |

**[5] `WHERE c.nome ILIKE 'a%'` (1 linha)**

| nome | cidade |
| :--- | :--- |
| Ana | Piracicaba |

**[6] `WHERE p.valor BETWEEN 150.00 AND 350.00` (3 linhas)**

| id_pedido | valor |
| :--- | :--- |
| 101 | 150.00 |
| 102 | 300.00 |
| 103 | 200.00 |

### Pegadinha do `<>` com `NULL`, `DISTINCT` e `CASE WHEN` (`[7]`–`[9]`)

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

**[7] `WHERE c.cidade <> 'Piracicaba' OR c.cidade IS NULL` (2 linhas)**

| id_cliente | nome | cidade |
| :--- | :--- | :--- |
| 2 | Bruno | Campinas |
| 3 | Carla | `NULL` |

*Sem `OR c.cidade IS NULL`, apenas `Bruno` apareceria.*

**[8] `SELECT DISTINCT c.cidade` (3 linhas)**

| cidade |
| :--- |
| Campinas |
| Piracicaba |
| `NULL` |

**[9] `CASE WHEN` — coluna calculada `faixa` (4 linhas)**

| id_pedido | valor | faixa |
| :--- | :--- | :--- |
| 101 | 150.00 | baixo |
| 102 | 300.00 | medio |
| 103 | 200.00 | medio |
| 104 | 500.00 | alto |

---

## 4. JOINs e agregação (com as pegadinhas mais comuns)

Agora cruzamos `clientes` e `pedidos`. Observe como **Diego** (sem pedido) e **Bruno** (com apenas um pedido `'cancelado'`) se comportam em cada consulta.

### `INNER JOIN`, `LEFT JOIN` e anti-join (`[10]`–`[12]`)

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

**[10] `INNER JOIN` (4 linhas — Diego fica de fora)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Ana | 101 | 150.00 |
| Ana | 102 | 300.00 |
| Bruno | 103 | 200.00 |
| Carla | 104 | 500.00 |

**[11] `LEFT JOIN` (5 linhas — Diego entra com `NULL`)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Ana | 101 | 150.00 |
| Ana | 102 | 300.00 |
| Bruno | 103 | 200.00 |
| Carla | 104 | 500.00 |
| Diego | `NULL` | `NULL` |

**[12] Anti-join (`LEFT JOIN` + `WHERE p.id_pedido IS NULL`) (1 linha)**

| nome | id_pedido | valor |
| :--- | :--- | :--- |
| Diego | `NULL` | `NULL` |

### `LEFT JOIN` + filtro no `ON` + `COUNT(coluna)` (`[13]`)

Esta consulta junta as pegadinhas 2 e 3 no mesmo cenário: queremos listar **todos os 4 clientes** com a quantidade de pedidos pagos (`Ana = 2`, `Bruno = 0`, `Carla = 1`, `Diego = 0`).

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
    alt="Consulta SQL [13] no DBeaver com LEFT JOIN, filtro no ON e COUNT(p.id_pedido) no PostgreSQL, exibindo Ana (2), Bruno (0), Carla (1) e Diego (0)."
    width="1920"
    height="1037"
    loading="lazy"
    decoding="async"
    style="margin: 0;"
  />
  <figcaption class="mt-2 px-1 font-mono text-xs text-tinta-suave">
    Execução da consulta [13] no DBeaver: filtro <code>p.status = 'pago'</code> no <code>ON</code> e <code>COUNT(p.id_pedido)</code> preservando Bruno e Diego com resultado 0.
  </figcaption>
</figure>

**[13] `LEFT JOIN` + filtro no `ON` + `COUNT(p.id_pedido)` (4 linhas)**

| nome | qtd_pagos |
| :--- | :--- |
| Ana | 2 |
| Bruno | 0 |
| Carla | 1 |
| Diego | 0 |

**Comparação: `COUNT(p.id_pedido)` vs. `COUNT(*)` (coluna extra apenas ilustrativa)**

| nome | `COUNT(p.id_pedido)` (correto) | `COUNT(*)` (pegadinha) |
| :--- | :--- | :--- |
| Ana | 2 | 2 |
| Bruno | 0 | 1 |
| Carla | 1 | 1 |
| Diego | 0 | 1 |

---

## Próximo passo: Parte 3

Com `SELECT`, `NULL`, `CASE WHEN`, `GROUP BY` e `JOINs` dominados, o próximo passo no PostgreSQL é montar consultas analíticas legíveis sem acumular subconsultas. Na **Parte 3**, vamos avançar sobre a mesma base com:

- **CTEs (`WITH`)** para dividir consultas longas em etapas claras;
- **Window Functions** (`ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG` e `LEAD`) para ranquear pedidos por cliente e comparar compras seguidas sem perder o detalhe de cada linha.

Enquanto isso, você pode revisar os fundamentos em [Comandos Básicos em MySQL (CRUD)](/post/crud/) ou explorar mais materiais de SQL e ciência de dados em [Roadmaps e Curadoria](/roadmaps/).

> **Nota de transparência:** o cenário SQL, os casos de borda e os testes no PostgreSQL (via DBeaver) foram desenvolvidos e validados pelo autor. Ferramentas de IA apoiaram na organização das seções e na revisão de clareza do texto, com conferência técnica final antes da publicação.
