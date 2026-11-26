---
title: Métodos de JOIN en Oracle
excerpt: Tres escenarios en los que cada método de unión (Nested Loops, Hash Join y Sort Merge) es el más adecuado.
publishDate: '2026-11-26'
order: 1
tags: [Oracle, SQL tuning, JOIN]
---

## Contexto

Laboratorio de *SQL tuning* basado en el capítulo 9.2, "Joins Methods", de la guía de ajuste de SQL de Oracle Database. En él se construyen tres escenarios de datos pensados para que, en cada uno, el optimizador prefiera un método de unión distinto. El material es de referencia del grupo, compartido por Erik Bautista.

## Objetivos

- Entender cómo une Oracle dos tablas y qué condiciones favorecen cada método.
- Leer planes de ejecución con `EXPLAIN PLAN` para comprobar qué método eligió el optimizador.
- Forzar un método con *hints* y comparar su plan con el que Oracle elige por sí solo.

## Desarrollo

El script limpia las tablas previas y arma tres partes, cada una con datos generados con `DBMS_RANDOM` y estadísticas recolectadas con `DBMS_STATS`.

| Parte | Escenario | Método esperado |
| --- | --- | --- |
| A | Una tabla grande (50.000 productos con clave primaria) y una chica (200 pedidos); la consulta toma solo 10 pedidos y busca cada producto. | Nested Loops |
| B | Dos tablas grandes sin ningún índice sobre la columna de unión, unidas completas y sin filtros. | Hash Join |
| C | Una tabla grande de clientes y una chica de rangos de edad, unidas por rango con `BETWEEN`. | Sort Merge Join |

## Qué muestra cada escenario

- **Nested Loops** conviene cuando pocas filas de la tabla externa buscan su pareja por un índice en la tabla interna.
- **Hash Join** conviene con volúmenes grandes y una unión por igualdad sin índices útiles: Oracle construye una tabla *hash* en memoria con la tabla más pequeña y recorre la otra una sola vez.
- **Sort Merge** aparece cuando la unión no es por igualdad, como en un rango, porque el *hash* no sirve para comparar rangos.

## Aprendizajes

- No existe un método de JOIN "mejor": depende del tamaño de las tablas, de los índices disponibles y del tipo de condición.
- Las estadísticas actualizadas son las que permiten al optimizador estimar bien los tamaños y elegir el plan correcto.
- Un *hint* sirve para experimentar, pero en producción es mejor dejar que el optimizador decida con buenas estadísticas e índices.

## Script

- [laboratorio_metodos_join.sql](https://github.com/Philyppe/Philyppe.github.io/blob/main/scripts/sql-avanzado/laboratorio_metodos_join.sql)
