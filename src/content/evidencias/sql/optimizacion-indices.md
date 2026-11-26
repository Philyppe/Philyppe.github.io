---
title: Optimización de consultas e índices en Oracle
excerpt: Laboratorio de 22 casos avanzados de ajuste de consultas, desde NULLs en índices hasta planes adaptativos y SQL Plan Baselines.
publishDate: '2026-11-26'
order: 2
tags: [Oracle, índices, optimización]
---

## Contexto

Laboratorio de nivel avanzado centrado en casos poco comunes de optimización en Oracle. Se asume dominio de `EXPLAIN PLAN` y `DBMS_XPLAN`, y está escrito en SQL puro: `DBMS_STATS` y `DBMS_SQLTUNE` se invocan con `CALL`. Algunas secciones requieren Oracle 12c, 19c o 21c y privilegios de DBA. El material es de referencia del grupo, compartido por Erik Bautista.

## Objetivos

- Reconocer por qué una consulta no usa un índice o elige un mal plan.
- Aplicar la herramienta adecuada para corregirlo: estadísticas, índices especiales, *hints*, *baselines* o el asesor de ajuste.
- Cerrar con un caso integrador: un error "intermitente" típico de planes que cambian.

## Casos que recorre el laboratorio

Cada sección trae teoría, un ejercicio y la verificación con el plan de ejecución.

**Índices y tipos de datos**
- NULLs en índices B-tree.
- Conversión implícita de tipos.
- *Index skip scan* con un índice compuesto.
- Índices *global* frente a *local* en tablas particionadas.
- Bitmap Join Index y *Star Transformation*.

**Estadísticas y estimación de cardinalidad**
- Estadísticas extendidas para columnas correlacionadas.
- *Cardinality feedback*.
- *SQL Plan Directives*.
- Estadísticas en tiempo real (21c).

**Planes y su estabilidad**
- *Bind peeking* y `CURSOR_SHARING`.
- Planes adaptativos (12c+).
- *SQL Plan Baselines*.
- Informes de uso de *hints*.

**Transformaciones del optimizador**
- *OR Expansion*, *Table Expansion* y *Join Factorization*.
- Tablas temporales de duración de cursor.
- *Bloom filters* en *hash join* paralelo.
- `NOT IN` frente a `NOT EXISTS` con NULLs.

**Automatización y asesoría**
- Indexación automática (`DBMS_AUTO_INDEX`, 19c+).
- *SQL Tuning Advisor* programático (`DBMS_SQLTUNE`).

## Aprendizajes

- Un índice B-tree no guarda filas cuyas columnas indexadas son todas NULL, así que `IS NULL` casi nunca lo usa.
- `NOT IN` con NULLs puede hacer que una consulta devuelva cero filas; `NOT EXISTS` evita ese problema.
- Muchos planes malos nacen de estimaciones erradas, y se corrigen con estadísticas mejores antes que con *hints*.
- Fijar un plan con *baselines* da estabilidad, pero conviene revisarlo cuando los datos cambian.

## Relacionado

Las malas estimaciones de cardinalidad suelen venir de estadísticas que no reflejan la distribución real. Ese tema se desarrolla en [Histogramas en Oracle](/evidencias/sql/histogramas/).

## Script

- [lab_optimizacion_indices_oracle.sql](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/sql-avanzado/lab_optimizacion_indices_oracle.sql)
