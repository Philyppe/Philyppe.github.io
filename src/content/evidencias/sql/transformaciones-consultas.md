---
title: Transformaciones de consultas en Oracle
excerpt: Revisión breve de cómo el optimizador reescribe una consulta antes de elegir el plan de ejecución.
publishDate: '2026-11-26'
order: 4
tags: [Oracle, optimización, investigación]
---

## Contexto

Tema de investigación complementario a los [histogramas](/evidencias/sql/histogramas/), tomado del capítulo 5 (*Query Transformations*) de la Oracle Database SQL Tuning Guide. Fue una lectura breve de los conceptos principales; no ejecuté los ejemplos de la guía.

## Idea central

Antes de elegir el plan, el optimizador puede reescribir la consulta en otra equivalente, que devuelve las mismas filas pero le ofrece más opciones de índices y de orden de unión. Solo la aplica si su costo es menor que el de la original, y como el costo depende de las estadísticas, este tema se conecta con el de los histogramas.

## Transformaciones principales

- **OR expansion:** un `OR` entre condiciones de columnas distintas se separa en consultas unidas con `UNION ALL`, para que cada una pueda usar su propio índice.
- **View merging:** el contenido de una vista se fusiona en la consulta que la usa, de modo que el optimizador ve todas las tablas juntas y puede probar más órdenes de unión.
- **Predicate pushing:** si una vista no se puede fusionar, el filtro de la consulta externa se mueve dentro de la vista para aplicarse lo más temprano posible.
- **Subquery unnesting:** una subconsulta (por ejemplo con `IN`) se convierte en una unión equivalente, siempre que se garantice el mismo resultado.

El capítulo también trata otras técnicas, como query rewrite con vistas materializadas, star transformation y join factorization, que no revisé en detalle.

## Aprendizajes

- El optimizador no siempre ejecuta la consulta tal como se escribió: la puede reescribir si la versión equivalente cuesta menos.
- Las llaves primarias y únicas ayudan a que el optimizador sepa si una transformación es segura.

## Fuente

- Oracle Database, *SQL Tuning Guide*, capítulo 5 «Query Transformations».
