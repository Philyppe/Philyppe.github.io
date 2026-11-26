---
title: Transformaciones de consultas en Oracle
excerpt: Investigación breve sobre cómo el optimizador reescribe una consulta antes de elegir el plan - OR expansion, view merging, predicate pushing y subquery unnesting.
publishDate: '2026-11-26'
order: 4
tags: [Oracle, optimización, transformaciones, investigación]
---

## Contexto

Tema de investigación complementario a la optimización de consultas, tomado del capítulo 5 (*Query Transformations*) de la **Oracle Database SQL Tuning Guide**. Junto con los [histogramas](/evidencias/sql/histogramas/), es uno de los temas que revisé por mi cuenta fuera de los talleres.

## Alcance

Fue una lectura breve: revisé los conceptos principales del capítulo y resumí las cuatro transformaciones más básicas. No ejecuté los ejemplos de la guía en mi propia base de datos, así que esta página es un resumen de lo aprendido y no un laboratorio.

## Idea central

Antes de elegir un plan de ejecución, el optimizador de Oracle puede reescribir la consulta en otra equivalente, es decir, que devuelve las mismas filas, pero que le da más opciones de caminos de acceso, de métodos de unión y de orden de unión. Las transformaciones no se aplican siempre: el optimizador compara el costo de la consulta original con el de la transformada y se queda con la más barata. Algunas, como la fusión de vistas muy simples, se aplican sin comparar costos porque siempre mejoran el plan.

Este punto conecta con los histogramas: como la decisión depende del costo, y el costo depende de las estimaciones de cardinalidad, unas estadísticas que no reflejan la distribución real pueden llevar al optimizador a rechazar una transformación que habría ayudado, o a aceptar una que no.

## Las cuatro transformaciones principales

### OR expansion

Si una consulta tiene un `OR` de nivel superior entre condiciones sobre columnas distintas, el optimizador puede separarlo en dos consultas unidas con `UNION ALL`, una por cada condición.

```sql
-- Consulta original
SELECT * FROM empleados e, departamentos d
WHERE (e.email = 'X' OR d.nombre = 'Y')
  AND e.departamento_id = d.departamento_id;

-- Equivalente tras la expansión (conceptual)
SELECT * FROM empleados e, departamentos d
WHERE e.email = 'X' AND e.departamento_id = d.departamento_id
UNION ALL
SELECT * FROM empleados e, departamentos d
WHERE d.nombre = 'Y' AND e.departamento_id = d.departamento_id;
```

**Para qué sirve:** con el `OR` junto, ninguna de las dos columnas puede usarse como llave de un índice y se recorren las tablas completas. Separadas, cada rama puede usar su propio índice. Desde Oracle 12.2 esto se muestra en el plan como una operación `UNION-ALL` dentro de una vista cuyo nombre empieza por `VW_ORE_`; antes se usaba el operador `CONCATENATION`.

### View merging (fusión de vistas)

Cuando una consulta usa una vista o una subconsulta en el `FROM`, el optimizador puede fusionar el bloque de la vista dentro del bloque externo, de modo que todas las tablas queden en un solo bloque.

- **Fusión simple:** para vistas de tipo selección, proyección y unión (*select-project-join*). Al quedar todas las tablas juntas, el optimizador puede probar más órdenes de unión y usar índices que antes no estaban disponibles, porque una vista sin fusionar se optimiza por separado.
- **Fusión compleja:** para vistas con `GROUP BY` o `DISTINCT`. El optimizador puede retrasar esas operaciones hasta después de las uniones. Según los datos, retrasarlas puede mejorar el rendimiento (si las uniones filtran muchas filas) o empeorarlo, por eso aquí siempre decide por costo.

No toda vista se puede fusionar: por ejemplo, las que tienen operadores de conjuntos, `CONNECT BY` o `MODEL` quedan fuera de la fusión simple. Cuando una vista compleja se fusiona, el plan puede mostrar una *projection view* con un nombre como `VM_NWVW_1`.

### Predicate pushing (empuje de predicados)

Si una vista no se puede fusionar, el optimizador puede "empujar" las condiciones del `WHERE` de la consulta externa hacia dentro de la vista.

```sql
-- La vista es un UNION, así que no se fusiona
SELECT apellido FROM todos_los_empleados_v WHERE departamento_id = 50;

-- El optimizador la trata como si el filtro estuviera dentro de cada rama
SELECT apellido FROM (
  SELECT ... FROM empleados WHERE departamento_id = 50
  UNION
  SELECT ... FROM contratistas WHERE departamento_id = 50
);
```

**Para qué sirve:** el filtro se aplica lo más temprano posible y cada bloque de la vista puede usar un índice sobre esa columna.

### Subquery unnesting (desanidar subconsultas)

El optimizador convierte una subconsulta anidada en una unión equivalente y luego optimiza la unión.

```sql
-- Original
SELECT * FROM ventas WHERE cliente_id IN (SELECT cliente_id FROM clientes);

-- Equivalente, válido si cliente_id es llave primaria de clientes
SELECT ventas.* FROM ventas, clientes
WHERE ventas.cliente_id = clientes.cliente_id;
```

**Condiciones:** solo se hace si el resultado garantiza las mismas filas que el original (aquí, por ser `cliente_id` llave primaria) y si la subconsulta no tiene funciones de agregación como `AVG`. Si no se puede, Oracle optimiza la consulta externa y la subconsulta como sentencias separadas y ejecuta la subconsulta primero. Las restricciones (*constraints*) bien definidas ayudan entonces a que el optimizador pueda transformar.

## Otras transformaciones del capítulo

El capítulo describe además otras técnicas que solo revisé a nivel de concepto:

| Técnica | Idea en una frase |
| --- | --- |
| Query rewrite con vistas materializadas | Reescribe una consulta para leer el resultado ya precalculado de una vista materializada compatible, si cuesta menos. |
| Star transformation | Evita recorrer completa la tabla de hechos de un esquema en estrella, filtrando primero por las dimensiones. |
| In-memory aggregation (`VECTOR GROUP BY`) | Agrega mientras escanea, con arreglos en memoria, en consultas de una tabla grande contra varias pequeñas. |
| Cursor-duration temporary tables | Guarda en memoria, mientras dura el cursor, resultados intermedios que una consulta compleja repite. |
| Table expansion | En una tabla particionada, usa índices en la parte de solo lectura y no en la parte activa, para no pagar el mantenimiento del índice. |
| Join factorization | Saca de las ramas de un `UNION ALL` los cálculos comunes, como una unión repetida. |

## Cómo verlas en la práctica

- Generar el plan con `EXPLAIN PLAN` y mostrarlo con `DBMS_XPLAN.DISPLAY`, y buscar operaciones como `UNION-ALL` dentro de una vista `VW_ORE_...` o vistas `VM_...` que delatan una transformación.
- Comparar el plan con y sin la transformación usando hints, que permiten orientar o desactivar algunas de ellas (por ejemplo `USE_CONCAT` y `NO_EXPAND` para la expansión de `OR`, `MERGE` y `NO_MERGE` para las vistas, `UNNEST` y `NO_UNNEST` para las subconsultas). La guía aclara que un hint puede vencer una decisión tomada por costo, pero no una restricción de validez.

## Aprendizajes

- El optimizador no ejecuta la consulta tal como se escribió: la puede reescribir si la versión equivalente cuesta menos.
- La forma de escribir una consulta influye en las opciones que tiene el optimizador; por ejemplo, un `OR` entre columnas de tablas distintas o una vista con `UNION` limitan los caminos de acceso hasta que se transforman.
- Las restricciones (llaves primarias y únicas) son información que el optimizador usa para saber si una transformación es segura.
- Todas las transformaciones basadas en costo dependen de buenas estadísticas, lo que une este tema con el de los histogramas.

## Fuente

- Oracle Database, *SQL Tuning Guide*, capítulo 5 «Query Transformations».
